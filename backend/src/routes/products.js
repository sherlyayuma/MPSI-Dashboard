import { Router } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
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

// get all products (normalize imageUrl -> full url if startsWith /uploads)
router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT id, name, description, category, price,
      image_url AS imageUrl, status, stock
      FROM products ORDER BY created_at DESC
    `)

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
        stock: r.stock != null ? Number(r.stock) : 0
      }
    })

    res.json(normalized)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to fetch products' })
  }
})

// create product: jika imageUrl relatif (startsWith /uploads) ubah jadi full URL saat menyimpan
router.post('/', async (req, res) => {
  try {
    const {
      name,
      description = '',
      category = '',
      price = 0,
      imageUrl = null,
      status = 'active',
      stock = 0
    } = req.body

    if (!name) return res.status(400).json({ message: 'Name is required' })

    // jika imageUrl relatif /uploads/..., simpan relative path or full URL as you want.
    // disini kita simpan full URL agar frontend gampang menampilkan.
    let storedImageUrl = imageUrl
    if (storedImageUrl && storedImageUrl.startsWith('/uploads')) {
      const base = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`
      storedImageUrl = `${base}${storedImageUrl}`
    }

    const [result] = await pool.query(
      `INSERT INTO products 
         (name, description, category, price, image_url, status, stock)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, description, category, price, storedImageUrl, status, stock]
    )

    const [rows] = await pool.query(
      `SELECT id, name, description, category, price,
      image_url AS imageUrl, status, stock FROM products WHERE id = ?`,
      [result.insertId]
    )

    // normalize returned row image url if needed
    const r = rows[0]
    let returnedImageUrl = r.imageUrl || null
    if (returnedImageUrl && returnedImageUrl.startsWith('/uploads')) {
      const base = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 3000}`
      returnedImageUrl = `${base}${returnedImageUrl}`
    }

    res.status(201).json({
      ...r,
      imageUrl: returnedImageUrl
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to create product' })
  }
})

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
      stock: 'stock'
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
      image_url AS imageUrl, status, stock FROM products WHERE id = ?`,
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

export default router