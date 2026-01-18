const pool = require('../db/database');
const { emitPortfolioUpdate, emitHoldingUpdate } = require('./walletController');

let io;

const setIo = (ioInstance) => {
  io = ioInstance;
};

const buyStock = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { stock_symbol, quantity, price } = req.body;
    const userId = req.user.userId;

    
    if (!stock_symbol || !quantity || !price) {
      return res.status(400).json({
        success: false,
        message: 'Stock symbol, quantity, and price are required'
      });
    }

    if (quantity <= 0 || price <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity and price must be positive numbers'
      });
    }

    const totalCost = quantity * price;

    await client.query('BEGIN');

    
    const userResult = await client.query(
      'SELECT balance FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const currentBalance = parseFloat(userResult.rows[0].balance);

    if (currentBalance < totalCost) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Insufficient funds'
      });
    }

    
    const stockResult = await client.query(
      'SELECT symbol FROM stocks WHERE symbol = $1',
      [stock_symbol.toUpperCase()]
    );

    if (stockResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Stock not available for trading'
      });
    }

    
    await client.query(
      'UPDATE users SET balance = balance - $1 WHERE id = $2',
      [totalCost, userId]
    );

    
    const holdingResult = await client.query(
      'SELECT * FROM holdings WHERE user_id = $1 AND stock_symbol = $2',
      [userId, stock_symbol.toUpperCase()]
    );

    if (holdingResult.rows.length > 0) {
      
      const existingHolding = holdingResult.rows[0];
      const totalQuantity = existingHolding.quantity + quantity;
      const totalValue = (existingHolding.quantity * existingHolding.average_price) + totalCost;
      const newAveragePrice = totalValue / totalQuantity;

      await client.query(
        'UPDATE holdings SET quantity = $1, average_price = $2, updated_at = CURRENT_TIMESTAMP WHERE user_id = $3 AND stock_symbol = $4',
        [totalQuantity, newAveragePrice, userId, stock_symbol.toUpperCase()]
      );
    } else {
      
      await client.query(
        'INSERT INTO holdings (user_id, stock_symbol, quantity, average_price) VALUES ($1, $2, $3, $4)',
        [userId, stock_symbol.toUpperCase(), quantity, price]
      );
    }

    
    await client.query(
      'INSERT INTO transactions (user_id, stock_symbol, transaction_type, price, quantity, total_amount) VALUES ($1, $2, $3, $4, $5, $6)',
      [userId, stock_symbol.toUpperCase(), 'BUY', price, quantity, totalCost]
    );

    await client.query('COMMIT');

    const transactionData = {
      stock_symbol: stock_symbol.toUpperCase(),
      quantity,
      price,
      total_amount: totalCost,
      type: 'BUY',
      user_id: userId,
      created_at: new Date().toISOString()
    };

    
    if (io) {
      emitPortfolioUpdate(userId, io);
      
      emitHoldingUpdate(userId, stock_symbol, io);
      
      io.emit('transactionUpdate', transactionData);
      
      io.emit('walletUpdate', { userId, type: 'BUY', amount: totalCost });
    }

    res.json({
      success: true,
      message: 'Stock purchased successfully',
      transaction: transactionData
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Buy stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  } finally {
    client.release();
  }
};

const sellStock = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { stock_symbol, quantity, price } = req.body;
    const userId = req.user.userId;

    
    if (!stock_symbol || !quantity || !price) {
      return res.status(400).json({
        success: false,
        message: 'Stock symbol, quantity, and price are required'
      });
    }

    if (quantity <= 0 || price <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity and price must be positive numbers'
      });
    }

    const totalRevenue = quantity * price;

    await client.query('BEGIN');

    
    const holdingResult = await client.query(
      'SELECT * FROM holdings WHERE user_id = $1 AND stock_symbol = $2',
      [userId, stock_symbol.toUpperCase()]
    );

    if (holdingResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'You do not own this stock'
      });
    }

    const holding = holdingResult.rows[0];

    if (holding.quantity < quantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'Insufficient stock quantity'
      });
    }

    
    await client.query(
      'UPDATE users SET balance = balance + $1 WHERE id = $2',
      [totalRevenue, userId]
    );

    
    const newQuantity = holding.quantity - quantity;
    
    if (newQuantity === 0) {
      
      await client.query(
        'DELETE FROM holdings WHERE user_id = $1 AND stock_symbol = $2',
        [userId, stock_symbol.toUpperCase()]
      );
    } else {
      
      await client.query(
        'UPDATE holdings SET quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2 AND stock_symbol = $3',
        [newQuantity, userId, stock_symbol.toUpperCase()]
      );
    }

    
    await client.query(
      'INSERT INTO transactions (user_id, stock_symbol, transaction_type, price, quantity, total_amount) VALUES ($1, $2, $3, $4, $5, $6)',
      [userId, stock_symbol.toUpperCase(), 'SELL', price, quantity, totalRevenue]
    );

    await client.query('COMMIT');

    const transactionData = {
      stock_symbol: stock_symbol.toUpperCase(),
      quantity,
      price,
      total_amount: totalRevenue,
      type: 'SELL',
      user_id: userId,
      created_at: new Date().toISOString()
    };

    
    if (io) {
      emitPortfolioUpdate(userId, io);
      
      emitHoldingUpdate(userId, stock_symbol, io);
      
      io.emit('transactionUpdate', transactionData);
      
      io.emit('walletUpdate', { userId, type: 'SELL', amount: totalRevenue });
    }

    res.json({
      success: true,
      message: 'Stock sold successfully',
      transaction: transactionData
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Sell stock error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  } finally {
    client.release();
  }
};

const getTransactionHistory = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { page = 1, limit = 50, stock_symbol } = req.query;
    
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT t.*, s.company_name 
      FROM transactions t
      JOIN stocks s ON t.stock_symbol = s.symbol
      WHERE t.user_id = $1
    `;
    const params = [userId];

    if (stock_symbol) {
      query += ' AND t.stock_symbol = $2';
      params.push(stock_symbol.toUpperCase());
    }

    query += ' ORDER BY t.timestamp DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: result.rows.length
      }
    });

  } catch (error) {
    console.error('Get transaction history error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

module.exports = {
  buyStock,
  sellStock,
  getTransactionHistory,
  setIo
};
