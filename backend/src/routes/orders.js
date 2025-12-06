import { Router } from 'express'
import { pool } from '../db.js'

const router = Router()

// GET /api/orders - list latest orders
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, customer_name, product_name, status, total_amount, created_at FROM orders ORDER BY created_at DESC LIMIT 100',
    )

    res.json(
      rows.map((row) => ({
        id: row.id,
        customer: row.customer_name,
        product: row.product_name,
        status: row.status,
        total: row.total_amount,
        createdAt: row.created_at,
      })),
    )
  } catch (err) {
    console.error('Error fetching orders', err)
    res.status(500).json({ message: 'Failed to fetch orders' })
  }
})

// PATCH /api/orders/:id - update order status
router.patch('/:id', async (req, res) => {
  const { id } = req.params
  const { status } = req.body

  try {
    const [result] = await pool.query(
      'UPDATE orders SET status = ? WHERE id = ? LIMIT 1',
      [status, id],
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Order not found' })
    }

    res.json({ message: `Order status updated to ${status}` })
  } catch (err) {
    console.error('Error updating order', err)
    res.status(500).json({ message: 'Failed to update order' })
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
         COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END), 0) AS revenue
       FROM orders`,
    )

    res.json({
      totalOrders: Number(counts.totalOrders || 0),
      completedOrders: Number(counts.completedOrders || 0),
      pendingOrders: Number(counts.pendingOrders || 0),
      cancelledOrders: Number(counts.cancelledOrders || 0),
      revenue: Number(counts.revenue || 0),
    })
  } catch (err) {
    console.error('Error fetching orders summary', err)
    res.status(500).json({ message: 'Failed to fetch orders summary' })
  }
})

// POST /api/orders - create new order
router.post('/', async (req, res) => {
  try {
    const { customer_name, product_name, total_amount, status = 'pending' } = req.body

    if (!customer_name || !product_name || !total_amount) {
      return res.status(400).json({ message: 'Customer name, product name, and total amount are required' })
    }

    const [result] = await pool.query(
      'INSERT INTO orders (customer_name, product_name, total_amount, status) VALUES (?, ?, ?, ?)',
      [customer_name, product_name, total_amount, status],
    )

    const newOrderId = result.insertId

    // === DECREMENT PRODUCT STOCK ===
    if (product_name) {
      // Find the product and decrement its stock
      const [products] = await pool.query('SELECT id, stock FROM products WHERE name = ?', [product_name])
      if (products.length > 0) {
        const product = products[0]
        const newStock = Math.max(0, product.stock - 1) // Ensure stock doesn't go below 0
        await pool.query('UPDATE products SET stock = ? WHERE id = ?', [newStock, product.id])
      }
    }
    // ===============================

    // Fetch the newly created order to return it
    const [rows] = await pool.query(
      'SELECT id, customer_name, product_name, status, total_amount, created_at FROM orders WHERE id = ?',
      [newOrderId],
    )

    const newOrder = rows[0]

    res.status(201).json({
      id: newOrder.id,
      customer: newOrder.customer_name,
      product: newOrder.product_name,
      status: newOrder.status,
      total: newOrder.total_amount,
      createdAt: newOrder.created_at,
    })
  } catch (err) {
    console.error('Error creating order', err)
    res.status(500).json({ message: 'Failed to create order' })
  }
})

export default router
