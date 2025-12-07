import cors from 'cors';
import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { seedDatabase } from './seed.js'; // Import seedDatabase

import expensesRouter from './routes/expenses.js';
import ordersRouter from './routes/orders.js';
import productsRouter from './routes/products.js';
import rawMaterialsRouter from './routes/rawMaterials.js';

const app = express();
const PORT = process.env.PORT || 3000;

// === FIX PATH UNTUK ES MODULES ===
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// === MIDDLEWARE ===
app.use(cors());
app.use(express.json());


const projectRoot = path.join(__dirname, '..'); 

// Tentukan Path Absolut ke folder 'uploads' di root proyek
const absoluteUploadsPath = path.join(projectRoot, 'uploads');

// Log path yang digunakan untuk debugging
console.log(`Serving static files from: ${absoluteUploadsPath}`); 

// Middleware yang melayani file statis dari path absolut
// Semua request ke /uploads/... akan disajikan dari folder 'uploads'
app.use('/uploads', express.static(absoluteUploadsPath));

// ---------------------------------------------------------------------

// === TEST ROUTE ===
app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'stitch-dashboard-backend'
  });
});

// === API ROUTES ===
app.use('/api/orders', ordersRouter);
app.use('/api/products', productsRouter);
app.use('/api/expenses', expensesRouter);
app.use('/api/raw-materials', rawMaterialsRouter);

// === ERROR HANDLER ===
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: 'Internal server error' });
});

// === RUN SERVER ===
async function startServer() {
  await seedDatabase(); // Run seeding before starting the server
  app.listen(PORT, () => {
    console.log(`Backend API running on http://localhost:${PORT}`);
  });
}

startServer();