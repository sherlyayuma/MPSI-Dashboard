import { Router } from 'express'
import { pool } from '../db.js'

const router = Router()

router.get('/', async (req, res) => {
  try {
    // Fetch orders
    const [orders] = await pool.query(
      `SELECT
         o.created_at AS date,
         'Order' AS type,
         GROUP_CONCAT(CONCAT(p.name, ' (', oi.quantity, ')') SEPARATOR ', ') AS description,
         o.total_amount AS amount
       FROM orders o
       JOIN order_items oi ON o.id = oi.order_id
       JOIN products p ON oi.product_id = p.id
       GROUP BY o.id
       ORDER BY o.created_at DESC`
    )

    // Fetch expenses
    const [expenses] = await pool.query(
      `SELECT
         created_at AS date,
         'Expense' AS type,
         description,
         amount
       FROM expenses
       ORDER BY created_at DESC`
    )

    // Combine and sort by date
    const allTransactions = [...orders, ...expenses]
    allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date))

    res.json(allTransactions)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Failed to fetch transactions' })
  }
})

export default router
