import { pool } from './db.js'

async function seedDatabase() {
  try {
    // Create products table if not exists
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        category VARCHAR(100),
        price DECIMAL(10, 2) NOT NULL,
        stock INT NOT NULL DEFAULT 0,
        available_stock INT NOT NULL DEFAULT 0,
        image_url VARCHAR(255),
        status VARCHAR(50) NOT NULL DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Products table checked/created.');

    // Create orders table if not exists
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        customer_name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(50) NOT NULL DEFAULT 'pending',
        total_amount DECIMAL(10, 2) NOT NULL
      );
    `);
    console.log('Orders table checked/created.');

    // Create order_items table if not exists
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        price_at_order DECIMAL(10, 2) NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      );
    `);
    console.log('Order_items table checked/created.');

    // Create expenses table if not exists
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS expenses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        date DATE NOT NULL,
        description VARCHAR(255) NOT NULL,
        category VARCHAR(100),
        supplier VARCHAR(255),
        amount DECIMAL(10, 2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Expenses table checked/created.');

    // Create raw_materials table if not exists
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS raw_materials (
        id INT AUTO_INCREMENT PRIMARY KEY,
        item_name VARCHAR(255) NOT NULL,
        raw_material_category VARCHAR(100) NOT NULL,
        unit VARCHAR(50) NOT NULL,
        total_stock INT NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('Raw_materials table checked/created.');

    // Insert some sample products if they don't exist
    const [productRows] = await pool.execute('SELECT COUNT(*) as count FROM products');
    if (productRows[0].count === 0) {
      await pool.execute(`
        INSERT INTO products (name, description, price, stock, available_stock, image_url) VALUES
        ('Kopi Arabica', 'Kopi bubuk Arabica murni 250gr', 75000, 100, 100, '/uploads/kopi_arabica.jpg'),
        ('Teh Hijau', 'Daun teh hijau pilihan 100gr', 30000, 150, 150, '/uploads/teh_hijau.jpg'),
        ('Madu Asli', 'Madu hutan murni 500ml', 90000, 80, 80, '/uploads/madu_asli.jpg');
      `);
      console.log('Sample products inserted.');
    }

  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

export { seedDatabase };
