import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();

// Get all raw materials
router.get('/', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM raw_materials');
        res.json(rows);
    } catch (err) {
        console.error('Error fetching raw materials:', err);
        res.status(500).json({ message: 'Failed to fetch raw materials from server', error: err.message });
    }
});

// Add a new raw material
router.post('/', async (req, res) => {
    const { item_name, raw_material_category, unit, total_stock } = req.body;
    if (!item_name || !raw_material_category || !unit || !total_stock) {
        return res.status(400).json({ message: 'All fields are required: item_name, raw_material_category, unit, total_stock' });
    }

    try {
        const [result] = await pool.query(
            'INSERT INTO raw_materials (item_name, raw_material_category, unit, total_stock) VALUES (?, ?, ?, ?)',
            [item_name, raw_material_category, unit, total_stock]
        );
        res.status(201).json({ message: 'Raw material added successfully', id: result.insertId });
    } catch (err) {
        console.error('Error adding raw material:', err);
        res.status(500).json({ message: 'Failed to add raw material to server', error: err.message });
    }
});

// Update an existing raw material
router.patch('/:id', async (req, res) => {
    const { id } = req.params;
    const { item_name, raw_material_category, unit, total_stock } = req.body;

    const allowedFields = ['item_name', 'raw_material_category', 'unit', 'total_stock'];
    const fieldsToUpdate = {};
    for (const field of allowedFields) {
        if (req.body[field] !== undefined) {
            fieldsToUpdate[field] = req.body[field];
        }
    }

    if (Object.keys(fieldsToUpdate).length === 0) {
        return res.status(400).json({ message: 'No fields to update provided' });
    }

    try {
        const updateKeys = Object.keys(fieldsToUpdate).map(key => `${key} = ?`).join(', ');
        const updateValues = Object.values(fieldsToUpdate);

        const [result] = await pool.query(
            `UPDATE raw_materials SET ${updateKeys} WHERE id = ?`,
            [...updateValues, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Raw material not found' });
        }
        res.json({ message: 'Raw material updated successfully' });
    } catch (err) {
        console.error('Error updating raw material:', err);
        res.status(500).json({ message: 'Failed to update raw material on server', error: err.message });
    }
});

// Delete a raw material
router.delete('/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const [result] = await pool.query('DELETE FROM raw_materials WHERE id = ?', [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Raw material not found' });
        }

        res.json({ message: 'Raw material deleted successfully' });
    } catch (err) {
        console.error('Error deleting raw material:', err);
        res.status(500).json({ message: 'Failed to delete raw material from server', error: err.message });
    }
});

export default router;
