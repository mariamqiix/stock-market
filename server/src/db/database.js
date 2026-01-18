const { Pool } = require('pg');


if (process.env.USE_SQLITE === 'true') {
  console.log('📄 Using SQLite database for development');
  module.exports = require('./sqlite');
} else {
  const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'stock_sim',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
  });

  
  pool.on('connect', () => {
    console.log('📊 Connected to PostgreSQL database');
  });

  pool.on('error', (err) => {
    console.error('Database connection error:', err);
  });

  module.exports = pool;
}