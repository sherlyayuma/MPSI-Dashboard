import { Router } from 'express'
import fs from 'fs'
import multer from 'multer'
import path from 'path'
import { pool } from '../db.js'

const router = Router()

// gunakan uploads di project root (process.cwd()) — konsisten dengan index.js yang serve ../uploads
const uploadsDir = path.join(process.cwd(), 'uploads')
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

// multer config
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9)
    cb(null, `product-${unique}${path.extname(file.originalname)}`)
  }
})
const upload = multer({ storage })

// SQL to create product_raw_materials table (execute this once in your database)
// CREATE TABLE product_raw_materials (
//     product_id INT NOT NULL,
//     raw_material_id INT NOT NULL,
//     quantity_used INT NOT NULL,
//     PRIMARY KEY (product_id, raw_material_id),
//     FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
//     FOREIGN KEY (raw_material_id) REFERENCES raw_materials(id) ON DELETE CASCADE
// );

// helper: build absolute backend URL (can override with BACKEND_URL env)
function backendBaseUrl(req) {
  // jika proxy atau env menyediakan BASE, gunakan itu agar url tidak hardcode
  const envUrl = process.env.BACKEND_URL
  if (envUrl) return envUrl.replace(/\/$/, '')
  // fallback: gunakan host dari request headers jika tersedia
  const host = req.get('host') || `localhost:${process.env.PORT || 3000}`
  const protocol = req.protocol || 'http'
  return `${protocol}://${host}`
}

// upload image -> return full url
router.post('/upload-image', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' })

  const filePath = `/uploads/${req.file.filename}`
  const fullUrl = `${backendBaseUrl(req)}${filePath}`
  res.status(201).json({ imageUrl: fullUrl })
})

// Get best-selling products
router.get('/bestselling', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.name, p.image_url AS imageUrl, p.price, SUM(oi.quantity) AS order_count
       FROM products p
       JOIN order_items oi ON p.id = oi.product_id
       GROUP BY p.id, p.name, p.image_url, p.price
       ORDER BY order_count DESC
       LIMIT 3`
    );

    const normalized = rows.map(r => {
      let imageUrl = r.imageUrl || null
      if (imageUrl && imageUrl.startsWith('/uploads')) {
        const base = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`
        imageUrl = `${base}${imageUrl}`
      } else if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
        const base = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`
        imageUrl = `${base}/${imageUrl}`
      }
      return {
        id: r.id,
        name: r.name,
        imageUrl,
        price: Number(r.price),
        order_count: Number(r.order_count),
      }
    })

    res.json(normalized);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch best-selling products' });
  }
});

// get all products (normalize imageUrl -> full url if startsWith /uploads)
router.get('/', async (req, res) => {
  try {
    const { name, category } = req.query;
    let query = `
      SELECT id, name, description, category, price,
      image_url AS imageUrl, status, available_stock
      FROM products
    `;
    const queryParams = [];
    const conditions = [];

    if (name) {
      conditions.push('name LIKE ?');
      queryParams.push(`%${name}%`);
    }
    if (category) {
      conditions.push('category LIKE ?');
      queryParams.push(`%${category}%`);
    }

    if (conditions.length > 0) {
      query += ` WHERE ${conditions.join(' AND ')}`;
    }

    query += ` ORDER BY created_at DESC`;

    const [rows] = await pool.query(query, queryParams);

    // normalisasi: jika imageUrl null atau relatif, ubah jadi full URL
    const normalized = rows.map(r => {
      let imageUrl = r.imageUrl || null
      if (imageUrl && imageUrl.startsWith('/uploads')) {
        // tidak punya akses ke req di sini, bangun using default backend host from env or localhost:PORT
        const base = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`
        imageUrl = `${base}${imageUrl}`
      } else if (imageUrl && !/^https?:\/\//i.test(imageUrl)) {
        // jika stored path tanpa leading slash, prefix juga
        const base = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`
        imageUrl = `${base}/${imageUrl}`
      }
      return {
        id: r.id,
        name: r.name,
        description: r.description || '',
        category: r.category || '',
        price: r.price != null ? Number(r.price) : 0,
        imageUrl,
        status: r.status || 'inactive',
        available_stock: r.available_stock != null ? Number(r.available_stock) : 0
      }
    })

    res.json(normalized)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to fetch products' })
  }
})

router.post('/', async (req, res) => {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();

        const {
            name,
            description = '',
            category = '',
            price = 0,
            imageUrl = null,
            status = 'active',
            available_stock = 0,
            materials = [] // Array of { raw_material_id, quantity_used }
        } = req.body;

        if (!name) return res.status(400).json({ message: 'Name is required' });

        let storedImageUrl = imageUrl;
        if (storedImageUrl && storedImageUrl.startsWith('/uploads')) {
            const base = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`;
            storedImageUrl = `${base}${storedImageUrl}`;
        }

        const [result] = await connection.query(
            `INSERT INTO products
             (name, description, category, price, image_url, status, available_stock)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [name, description, category, price, storedImageUrl, status, available_stock]
        );

        const productId = result.insertId;

        for (const material of materials) {
            const { raw_material_id, quantity_used } = material;
            if (!raw_material_id || !quantity_used) {
                console.warn('Skipping invalid material data:', material);
                continue; // Skip this material if data is invalid
            }

            console.log(`Processing material - ID: ${raw_material_id}, Quantity Used: ${quantity_used}`);

            // Insert into product_raw_materials
            await connection.query(
                'INSERT INTO product_raw_materials (product_id, raw_material_id, quantity_used) VALUES (?, ?, ?)',
                [productId, raw_material_id, quantity_used]
            );

            // Update raw_materials stock
            const [updateResult] = await connection.query(
                'UPDATE raw_materials SET total_stock = total_stock - ? WHERE id = ?',
                [quantity_used, raw_material_id]
            );
            console.log(`Raw material ${raw_material_id} updated. Affected rows: ${updateResult.affectedRows}`);
        }

        await connection.commit();

        const [rows] = await pool.query(
            `SELECT id, name, description, category, price,
            image_url AS imageUrl, status, available_stock FROM products WHERE id = ?`,
            [productId]
        );

        const r = rows[0];
        let returnedImageUrl = r.imageUrl || null;
        if (returnedImageUrl && returnedImageUrl.startsWith('/uploads')) {
            const base = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`;
            returnedImageUrl = `${base}${returnedImageUrl}`;
        }

        res.status(201).json({
            ...r,
            imageUrl: returnedImageUrl,
            available_stock: r.available_stock
        });
    } catch (err) {
        await connection.rollback();
        console.error(err);
        res.status(500).json({ message: 'Failed to create product', error: err.message });
    } finally {
        connection.release();
    }
});

router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params

    const allowed = {
      name: 'name',
      description: 'description',
      category: 'category',
      price: 'price',
      imageUrl: 'image_url',
      status: 'status',
      stock: 'stock',
      available_stock: 'available_stock'
    }

    const fields = []
    const values = []

    Object.keys(req.body).forEach((key) => {
      if (allowed[key]) {
        let value = req.body[key]
        if (key === 'imageUrl' && value && value.startsWith('/uploads')) {
          const base = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`
          value = `${base}${value}`
        }
        fields.push(`${allowed[key]} = ?`)
        values.push(value)
      }
    })

    if (fields.length === 0)
      return res.status(400).json({ message: 'No fields to update' })

    values.push(id)

    await pool.query(
      `UPDATE products SET ${fields.join(', ')} WHERE id = ?`,
      values
    )

    const [rows] = await pool.query(
      `SELECT id, name, description, category, price,
      image_url AS imageUrl, status, stock, available_stock FROM products WHERE id = ?`,
      [id]
    )

    // normalize image url for response
    const r = rows[0]
    let returnedImageUrl = r.imageUrl || null
    if (returnedImageUrl && returnedImageUrl.startsWith('/uploads')) {
      const base = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`
      returnedImageUrl = `${base}${returnedImageUrl}`
    }

    res.json({ ...r, imageUrl: returnedImageUrl })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to update product' })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query('DELETE FROM products WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to delete product' });
  }
});

export default router