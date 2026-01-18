const pool = require('../db/database');

let stockService;

const setStockService = (service) => {
  stockService = service;
};

const getPortfolio = async (req, res) => {
  try {
    const userId = req.user.userId;

    
    const userResult = await pool.query(
      'SELECT balance FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const balance = parseFloat(userResult.rows[0].balance);

    
    const holdingsResult = await pool.query(
      `SELECT h.*, s.company_name 
       FROM holdings h
       JOIN stocks s ON h.stock_symbol = s.symbol
       WHERE h.user_id = $1
       ORDER BY h.updated_at DESC`,
      [userId]
    );

    const holdings = holdingsResult.rows;
    let totalPortfolioValue = balance;
    let totalInvestedAmount = 0;

    
    const enrichedHoldings = holdings.map(holding => {
      let currentPrice = 0;
      let currentValue = 0;
      let profitLoss = 0;
      let profitLossPercent = 0;
      const totalCost = holding.quantity * holding.average_price;
      
      totalInvestedAmount += totalCost; 

      if (stockService) {
        const currentStock = stockService.getStockBySymbol(holding.stock_symbol);
        if (currentStock) {
          currentPrice = currentStock.price;
          currentValue = holding.quantity * currentPrice;
          profitLoss = currentValue - totalCost;
          profitLossPercent = totalCost > 0 ? (profitLoss / totalCost) * 100 : 0;
          totalPortfolioValue += currentValue;
        } else {
          
          currentPrice = holding.average_price;
          currentValue = totalCost;
          totalPortfolioValue += currentValue;
        }
      }

      return {
        ...holding,
        current_price: currentPrice,
        current_value: currentValue,
        total_cost: totalCost,
        profit_loss: profitLoss,
        profit_loss_percent: profitLossPercent
      };
    });

    const totalProfitLoss = (totalPortfolioValue - balance) - totalInvestedAmount;
    const totalProfitLossPercent = totalInvestedAmount > 0 ? (totalProfitLoss / totalInvestedAmount) * 100 : 0;

    res.json({
      success: true,
      data: {
        balance,
        total_portfolio_value: totalPortfolioValue,
        total_invested: totalInvestedAmount,
        total_profit_loss: totalProfitLoss,
        total_profit_loss_percent: totalProfitLossPercent,
        holdings: enrichedHoldings
      }
    });

  } catch (error) {
    console.error('Get portfolio error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

const getPortfolioSummary = async (req, res) => {
  try {
    const userId = req.user.userId;

    
    const userResult = await pool.query(
      'SELECT balance FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const balance = parseFloat(userResult.rows[0].balance);

    
    const holdingsResult = await pool.query(
      `SELECT 
         COUNT(*) as holding_count,
         COALESCE(SUM(quantity * average_price), 0) as total_invested
       FROM holdings 
       WHERE user_id = $1`,
      [userId]
    );

    const holdingCount = parseInt(holdingsResult.rows[0].holding_count);
    const totalInvested = parseFloat(holdingsResult.rows[0].total_invested);

    let currentPortfolioValue = totalInvested;
    let totalProfitLoss = 0;
    let totalProfitLossPercent = 0;
    let holdings = [];

    
    if (holdingCount > 0 && stockService) {
      const currentHoldingsResult = await pool.query(
        `SELECT h.*, s.company_name 
         FROM holdings h
         JOIN stocks s ON h.stock_symbol = s.symbol
         WHERE h.user_id = $1`,
        [userId]
      );

      holdings = currentHoldingsResult.rows;
      currentPortfolioValue = 0;
      
      holdings.forEach(holding => {
        const currentStock = stockService.getStockBySymbol(holding.stock_symbol);
        if (currentStock) {
          currentPortfolioValue += holding.quantity * currentStock.price;
        } else {
          currentPortfolioValue += holding.quantity * holding.average_price; 
        }
      });

      totalProfitLoss = currentPortfolioValue - totalInvested;
      totalProfitLossPercent = totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : 0;
    }

    const totalAccountValue = balance + currentPortfolioValue;

    res.json({
      success: true,
      data: {
        cash_balance: balance,
        total_invested: totalInvested,
        total_portfolio_value: totalAccountValue,
        total_profit_loss: totalProfitLoss,
        total_profit_loss_percent: totalProfitLossPercent,
        total_holdings: holdingCount,
        holdings: holdings
      }
    });

  } catch (error) {
    console.error('Get portfolio summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

const getHolding = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { symbol } = req.params;

    const result = await pool.query(
      `SELECT h.*, s.company_name 
       FROM holdings h
       JOIN stocks s ON h.stock_symbol = s.symbol
       WHERE h.user_id = $1 AND h.stock_symbol = $2`,
      [userId, symbol.toUpperCase()]
    );

    if (result.rows.length === 0) {
      
      return res.json({
        success: true,
        data: null,
        message: 'No holdings found for this stock'
      });
    }

    const holding = result.rows[0];
    let enrichedHolding = { ...holding };

    
    if (stockService) {
      const currentStock = stockService.getStockBySymbol(holding.stock_symbol);
      if (currentStock) {
        const currentValue = holding.quantity * currentStock.price;
        const totalCost = holding.quantity * holding.average_price;
        const profitLoss = currentValue - totalCost;

        enrichedHolding = {
          ...holding,
          current_price: currentStock.price,
          current_value: currentValue,
          total_cost: totalCost,
          profit_loss: profitLoss,
          profit_loss_percent: (profitLoss / totalCost) * 100
        };
      }
    }

    res.json({
      success: true,
      data: enrichedHolding
    });

  } catch (error) {
    console.error('Get holding error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};


const calculatePortfolioSummary = async (userId) => {
  try {
    
    const userResult = await pool.query(
      'SELECT balance FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      return null;
    }

    const balance = parseFloat(userResult.rows[0].balance);

    
    const holdingsResult = await pool.query(
      `SELECT 
         COUNT(*) as holding_count,
         COALESCE(SUM(quantity * average_price), 0) as total_invested
       FROM holdings 
       WHERE user_id = $1`,
      [userId]
    );

    const holdingCount = parseInt(holdingsResult.rows[0].holding_count);
    const totalInvested = parseFloat(holdingsResult.rows[0].total_invested);

    let currentPortfolioValue = totalInvested;
    let totalProfitLoss = 0;
    let totalProfitLossPercent = 0;

    
    const detailedHoldingsResult = await pool.query(
      `SELECT h.*, s.company_name 
       FROM holdings h
       JOIN stocks s ON h.stock_symbol = s.symbol
       WHERE h.user_id = $1`,
      [userId]
    );

    const holdings = detailedHoldingsResult.rows;

    
    if (holdingCount > 0 && stockService) {
      currentPortfolioValue = 0;
      holdings.forEach(holding => {
        const currentStock = stockService.getStockBySymbol(holding.stock_symbol);
        if (currentStock) {
          currentPortfolioValue += holding.quantity * currentStock.price;
        } else {
          currentPortfolioValue += holding.quantity * holding.average_price;
        }
      });

      totalProfitLoss = currentPortfolioValue - totalInvested;
      totalProfitLossPercent = totalInvested > 0 ? (totalProfitLoss / totalInvested) * 100 : 0;
    }

    return {
      cash_balance: balance,
      total_portfolio_value: currentPortfolioValue + balance,
      total_invested: totalInvested,
      total_profit_loss: totalProfitLoss,
      total_profit_loss_percent: totalProfitLossPercent,
      total_holdings: holdingCount,
      holdings: holdings
    };
  } catch (error) {
    console.error('Error calculating portfolio summary:', error);
    return null;
  }
};


const emitPortfolioUpdate = async (userId, io) => {
  try {
    const portfolioSummary = await calculatePortfolioSummary(userId);
    if (portfolioSummary && io) {
      
      io.emit('portfolioUpdate', portfolioSummary);
    }
  } catch (error) {
    console.error('Error emitting portfolio update:', error);
  }
};


const emitHoldingUpdate = async (userId, stockSymbol, io) => {
  try {
    if (!io) return;
    
    
    const result = await pool.query(
      `SELECT h.*, s.company_name 
       FROM holdings h
       JOIN stocks s ON h.stock_symbol = s.symbol
       WHERE h.user_id = $1 AND h.stock_symbol = $2`,
      [userId, stockSymbol.toUpperCase()]
    );

    const holding = result.rows[0] || null;
    
    
    io.emit('holdingUpdate', {
      userId,
      stockSymbol: stockSymbol.toUpperCase(),
      holding
    });
  } catch (error) {
    console.error('Error emitting holding update:', error);
  }
};

module.exports = {
  getPortfolio,
  getPortfolioSummary,
  getHolding,
  setStockService,
  emitPortfolioUpdate,
  emitHoldingUpdate,
  calculatePortfolioSummary
};