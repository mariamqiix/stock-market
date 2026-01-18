const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');


const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'stock_sim.db');

class SQLiteDatabase {
  constructor() {
    this.db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening SQLite database:', err);
      } else {
        console.log('📊 Connected to SQLite database');
        this.initializeTables();
      }
    });
  }

  initializeTables() {
    const queries = [
      `CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        balance REAL DEFAULT 1000000.00,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS stocks (
        symbol TEXT PRIMARY KEY,
        company_name TEXT NOT NULL,
        sector TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      
      `CREATE TABLE IF NOT EXISTS holdings (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
        user_id TEXT,
        stock_symbol TEXT,
        quantity INTEGER NOT NULL CHECK (quantity >= 0),
        average_price REAL NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (stock_symbol) REFERENCES stocks(symbol),
        UNIQUE(user_id, stock_symbol)
      )`,
      
      `CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
        user_id TEXT,
        stock_symbol TEXT,
        transaction_type TEXT NOT NULL CHECK (transaction_type IN ('BUY', 'SELL')),
        price REAL NOT NULL,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        total_amount REAL NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (stock_symbol) REFERENCES stocks(symbol)
      )`,
      
      `CREATE TABLE IF NOT EXISTS price_history (
        id TEXT PRIMARY KEY DEFAULT (hex(randomblob(16))),
        stock_symbol TEXT,
        price REAL NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (stock_symbol) REFERENCES stocks(symbol)
      )`
    ];

    queries.forEach((query, index) => {
      this.db.run(query, (err) => {
        if (err) {
          console.error(`Error creating table ${index + 1}:`, err);
        } else if (index === queries.length - 1) {
          this.insertInitialStocks();
        }
      });
    });

    
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_holdings_user ON holdings(user_id)`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id)`);
    this.db.run(`CREATE INDEX IF NOT EXISTS idx_price_history_symbol ON price_history(stock_symbol)`);
  }

  insertInitialStocks() {
    const stocks = [
      ['AAPL', 'Apple Inc.', 'Technology'],
      ['MSFT', 'Microsoft Corporation', 'Technology'],
      ['GOOG', 'Alphabet Inc.', 'Technology'],
      ['AMZN', 'Amazon.com Inc.', 'E-commerce'],
      ['META', 'Meta Platforms Inc.', 'Technology'],
      ['TSLA', 'Tesla Inc.', 'Automotive'],
      ['NVDA', 'NVIDIA Corporation', 'Technology'],
      ['NFLX', 'Netflix Inc.', 'Entertainment'],
      ['AMD', 'Advanced Micro Devices', 'Technology'],
      ['INTC', 'Intel Corporation', 'Technology'],
      ['IBM', 'International Business Machines', 'Technology'],
      ['ORCL', 'Oracle Corporation', 'Technology'],
      ['BABA', 'Alibaba Group', 'E-commerce'],
      ['JPM', 'JPMorgan Chase & Co.', 'Financial'],
      ['BAC', 'Bank of America', 'Financial'],
      ['V', 'Visa Inc.', 'Financial'],
      ['MA', 'Mastercard Inc.', 'Financial'],
      ['WMT', 'Walmart Inc.', 'Retail'],
      ['DIS', 'The Walt Disney Company', 'Entertainment'],
      ['KO', 'The Coca-Cola Company', 'Consumer Goods']
    ];

    const insertStock = this.db.prepare(`
      INSERT OR IGNORE INTO stocks (symbol, company_name, sector) 
      VALUES (?, ?, ?)
    `);

    stocks.forEach(([symbol, company, sector]) => {
      insertStock.run(symbol, company, sector);
    });

    insertStock.finalize();
    console.log('✅ Initial stocks inserted');
  }

  
  query(text, params = []) {
    return new Promise((resolve, reject) => {
      if (text.toLowerCase().includes('select')) {
        this.db.all(text, params, (err, rows) => {
          if (err) {
            reject(err);
          } else {
            resolve({ rows });
          }
        });
      } else {
        this.db.run(text, params, function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ 
              rows: [], 
              rowsAffected: this.changes,
              lastID: this.lastID 
            });
          }
        });
      }
    });
  }

  connect() {
    
    return Promise.resolve({
      query: this.query.bind(this),
      release: () => {}
    });
  }

  on(event, callback) {
    
    if (event === 'connect') {
      setTimeout(callback, 100);
    }
  }
}

module.exports = new SQLiteDatabase();