import { Router } from 'express';
import { pool } from '../db.js';

const router = Router()

// Add a new table for order_items if it doesn't exist. Execute this once.
// CREATE TABLE order_items (
//     order_id INT NOT NULL,
//     product_id INT NOT NULL,
//     quantity INT NOT NULL,
//     price_at_order DECIMAL(10, 2) NOT NULL,
//     PRIMARY KEY (order_id, product_id),
//     FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
//     FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
// );

// GET /api/orders - list latest orders
router.get('/', async (req, res) => {
  try {
    const [ordersRows] = await pool.query(
      'SELECT id, customer_name, status, total_amount, created_at FROM orders ORDER BY created_at DESC LIMIT 100'
    );

    const ordersWithProducts = await Promise.all(
      ordersRows.map(async (order) => {
        const [itemsRows] = await pool.query(
          'SELECT oi.product_id, p.name as product_name, oi.quantity FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?',
          [order.id]
        );
        return {
          id: order.id,
          customer: order.customer_name,
          status: order.status,
          total: order.total_amount,
          createdAt: order.created_at,
          products: itemsRows.map((item) => ({
            product_id: item.product_id,
            product_name: item.product_name,
            quantity: item.quantity,
          })),
        };
      })
    );

    res.json(ordersWithProducts);
  } catch (err) {
    console.error('Error fetching orders', err);
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
});

// PATCH /api/orders/:id - update order status
router.patch('/:id', async (req, res) => {
  const { id } = req.params
  const { status } = req.body

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // 1. Get current order status and products
    const [currentOrderRows] = await connection.query(
      'SELECT status FROM orders WHERE id = ?',
      [id]
    );

    if (currentOrderRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }

    const oldStatus = currentOrderRows[0].status;

    // 2. Update order status
    const [result] = await connection.query(
      'UPDATE orders SET status = ? WHERE id = ? LIMIT 1',
      [status, id],
    )

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Order not found' })
    }

    // 3. Handle stock update if status changes to cancelled
    if (status === 'cancelled' && oldStatus !== 'cancelled') {
      const [orderItems] = await connection.query(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
        [id]
      );

      for (const item of orderItems) {
        await connection.query(
          'UPDATE products SET available_stock = available_stock + ? WHERE id = ?',
          [item.quantity, item.product_id]
        );
      }
    }
    
    // 4. Handle stock decrement if status changes from cancelled to active/pending
    if ((status === 'pending' || status === 'completed') && oldStatus === 'cancelled') {
      const [orderItems] = await connection.query(
        'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
        [id]
      );

      for (const item of orderItems) {
        // We need to fetch the current stock to ensure we don't go negative
        const [productStockRows] = await connection.query(
          'SELECT available_stock, name FROM products WHERE id = ?',
          [item.product_id]
        );

        if (productStockRows.length === 0) {
          await connection.rollback();
          return res.status(404).json({ message: `Product with ID ${item.product_id} not found.` });
        }

        const currentStock = productStockRows[0].available_stock;
        const productName = productStockRows[0].name;

        if (currentStock < item.quantity) {
          await connection.rollback();
          return res.status(400).json({ message: `Insufficient stock for product ${productName}. Available: ${currentStock}, Requested: ${item.quantity}.` });
        }

        await connection.query(
          'UPDATE products SET available_stock = available_stock - ? WHERE id = ?',
          [item.quantity, item.product_id]
        );
      }
    }

    await connection.commit();
    res.json({ message: `Order status updated to ${status}` })
  } catch (err) {
    await connection.rollback();
    console.error('Error updating order', err)
    res.status(500).json({ message: err.message || 'Failed to update order' })
  } finally {
    connection.release();
  }
})

// GET /api/orders/summary - simple summary (counts + total revenue)
router.get('/summary', async (_req, res) => {
  try {
    const [[counts]] = await pool.query(
      `SELECT
         COUNT(*) AS totalOrders,
         SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completedOrders,
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END)   AS pendingOrders,
         SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelledOrders,
         COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END), 0) AS revenue,
         COALESCE(SUM(CASE WHEN status = 'completed' AND created_at >= CURDATE() THEN total_amount ELSE 0 END), 0) AS dailyRevenue,
         COALESCE(SUM(CASE WHEN status = 'completed' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 1 MONTH) THEN total_amount ELSE 0 END), 0) AS monthlyRevenue
       FROM orders`,
    )

    const [[productCounts]] = await pool.query(
      `SELECT
         COUNT(CASE WHEN status = 'active' THEN 1 ELSE NULL END) AS activeProducts,
         SUM(CASE WHEN available_stock <= 5 AND status = 'active' THEN 1 ELSE 0 END) AS lowStockProducts
       FROM products`,
    );

    res.json({
      totalOrders: Number(counts.totalOrders || 0),
      completedOrders: Number(counts.completedOrders || 0),
      pendingOrders: Number(counts.pendingOrders || 0),
      cancelledOrders: Number(counts.cancelledOrders || 0),
      revenue: Number(counts.revenue || 0),
      dailyRevenue: Number(counts.dailyRevenue || 0),
      monthlyRevenue: Number(counts.monthlyRevenue || 0),
      activeProducts: Number(productCounts.activeProducts || 0),
      lowStockProducts: Number(productCounts.lowStockProducts || 0),
    })
  } catch (err) {
    console.error('Error fetching orders summary', err)
    res.status(500).json({ message: 'Failed to fetch orders summary' })
  }
})

// POST /api/orders - create new order with multiple products
router.post('/', async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const { customer_name, status = 'pending', products } = req.body;

    if (!customer_name || !products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ message: 'Customer name and at least one product with quantity are required' });
    }

    let total_amount = 0;
    const productDetails = [];

    for (const item of products) {
      const { product_id, quantity } = item;
      if (!product_id || !quantity || quantity <= 0) {
        throw new Error('Invalid product data: product_id and quantity (must be > 0) are required');
      }

      const [prodRows] = await connection.query(
        'SELECT id, name, price, available_stock FROM products WHERE id = ?',
        [product_id]
      );
      if (prodRows.length === 0) {
        throw new Error(`Product with ID ${product_id} not found`);
      }

      const product = prodRows[0];
      if (product.available_stock < quantity) {
        throw new Error(`Insufficient stock for product ${product.name}. Available: ${product.available_stock}, Requested: ${quantity}`);
      }

      total_amount += product.price * quantity;
      productDetails.push({ ...product, quantity });
    }

    const [orderResult] = await connection.query(
      'INSERT INTO orders (customer_name, total_amount, status) VALUES (?, ?, ?)',
      [customer_name, total_amount, status]
    );
    const newOrderId = orderResult.insertId;

    for (const item of productDetails) {
      await connection.query(
        'INSERT INTO order_items (order_id, product_id, quantity, price_at_order) VALUES (?, ?, ?, ?)',
        [newOrderId, item.id, item.quantity, item.price]
      );
      // Decrement product stock
      await connection.query(
        'UPDATE products SET available_stock = available_stock - ? WHERE id = ?',
        [item.quantity, item.id]
      );
    }

    await connection.commit();

    // Fetch the newly created order and its items to return it
    const [newOrderRows] = await connection.query(
      'SELECT id, customer_name, status, total_amount, created_at FROM orders WHERE id = ?',
      [newOrderId]
    );
    const newOrder = newOrderRows[0];

    const [orderItemsRows] = await connection.query(
      'SELECT oi.product_id, p.name as product_name, oi.quantity, oi.price_at_order FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?',
      [newOrderId]
    );

    res.status(201).json({
      id: newOrder.id,
      customer: newOrder.customer_name,
      status: newOrder.status,
      total: newOrder.total_amount,
      createdAt: newOrder.created_at,
      products: orderItemsRows.map(item => ({
        product_id: item.product_id,
        product_name: item.product_name,
        quantity: item.quantity,
        price_at_order: item.price_at_order,
      })),
    });

  } catch (err) {
    await connection.rollback();
    console.error('Error creating order with multiple products', err);
    res.status(500).json({ message: err.message || 'Failed to create order with multiple products' });
  } finally {
    connection.release();
  }
});

export default router
