import { Router } from 'express'
import { pool } from '../db.js'

const router = Router()

// GET /api/expenses - Get all expenses
router.get('/', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, date, description, category, supplier, amount FROM expenses ORDER BY date DESC',
    )

    res.json(
      rows.map((row) => ({
        id: row.id,
        date: row.date,
        description: row.description,
        category: row.category,
        supplier: row.supplier || '',
        amount: Number(row.amount),
      })),
    )
  } catch (err) {
    console.error('Error fetching expenses', err)
    res.status(500).json({ message: 'Failed to fetch expenses' })
  }
})

// POST /api/expenses - Add a new expense
router.post('/', async (req, res) => {
  try {
    const { date, description, category, amount } = req.body

    if (!date || !description || !category || !amount) {
      return res.status(400).json({ message: 'Date, description, category, and amount are required' })
    }

    const [result] = await pool.query(
      'INSERT INTO expenses (date, description, category, amount) VALUES (?, ?, ?, ?)',
      [date, description, category, amount],
    )

    const newExpenseId = result.insertId
    const [rows] = await pool.query(
      'SELECT id, date, description, category, amount FROM expenses WHERE id = ?',
      [newExpenseId],
    )

    res.status(201).json(rows[0])
  } catch (err) {
    console.error('Error adding expense', err)
    res.status(500).json({ message: 'Failed to add expense' })
  }
})

// PATCH /api/expenses/:id - Update an existing expense
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { date, description, category, amount } = req.body

    const fields = []
    const values = []

    if (date !== undefined) {
      fields.push('date = ?')
      values.push(date)
    }
    if (description !== undefined) {
      fields.push('description = ?')
      values.push(description)
    }
    if (category !== undefined) {
      fields.push('category = ?')
      values.push(category)
    }
    if (amount !== undefined) {
      fields.push('amount = ?')
      values.push(amount)
    }

    if (fields.length === 0) {
      return res.status(400).json({ message: 'No fields to update' })
    }

    values.push(id)

    const [result] = await pool.query(
      `UPDATE expenses SET ${fields.join(', ')} WHERE id = ? LIMIT 1`,
      values,
    )

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Expense not found' })
    }

    const [rows] = await pool.query(
      'SELECT id, date, description, category, amount FROM expenses WHERE id = ?',
      [id],
    )

    res.json(rows[0])
  } catch (err) {
    console.error('Error updating expense', err)
    res.status(500).json({ message: 'Failed to update expense' })
  }
})

export default router
