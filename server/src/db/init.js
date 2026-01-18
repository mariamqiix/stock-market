const pool = require('./database');
const fs = require('fs');
const path = require('path');

async function initializeDatabase() {
  try {
    const schemaSQL = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(schemaSQL);
    console.log('✅ Database schema initialized successfully');
  } catch (error) {
    console.error('❌ Error initializing database:', error);
    throw error;
  }
}

async function resetDatabase() {
  try {
    await pool.query(`
      DROP TABLE IF EXISTS price_history CASCADE;
      DROP TABLE IF EXISTS transactions CASCADE;
      DROP TABLE IF EXISTS holdings CASCADE;
      DROP TABLE IF EXISTS stocks CASCADE;
      DROP TABLE IF EXISTS users CASCADE;
    `);
    console.log('🗑️  Database tables dropped');
    await initializeDatabase();
  } catch (error) {
    console.error('❌ Error resetting database:', error);
    throw error;
  }
}

module.exports = {
  initializeDatabase,
  resetDatabase
};