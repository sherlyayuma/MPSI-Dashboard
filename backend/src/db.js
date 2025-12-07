import mysql from 'mysql2/promise'

const {
  DB_HOST = 'localhost',
  DB_PORT = 3306,
  DB_USER = 'root',
  DB_PASSWORD = '12',
  DB_NAME = 'stitch_dashboard',
} = process.env

console.log('Database Connection Details:');
console.log(`Host: ${DB_HOST}`);
console.log(`Port: ${DB_PORT}`);
console.log(`User: ${DB_USER}`);
console.log(`Password: ${DB_PASSWORD ? '*****' : ''}`); // Mask password
console.log(`Database: ${DB_NAME}`);

export const pool = mysql.createPool({
  host: DB_HOST,
  port: DB_PORT,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
})
