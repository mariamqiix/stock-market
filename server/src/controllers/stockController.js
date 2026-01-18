const pool = require('../db/database');
const StockService = require('../services/StockService');



let stockService;

const setStockService = (service) => {
  stockService = service;
};

const getAllStocks = async (req, res) => {
  try {
    if (!stockService) {
      return res.status(500).json({
        success: false,
        message: 'Stock service not available'
      });
    }

    const stocks = stockService.getCurrentStocks();
    
    res.json({
      success: true,
      data: stocks
    });
  } catch (error) {
    console.error('Error getting stocks:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

const getStockBySymbol = async (req, res) => {
  try {
    const { symbol } = req.params;
    
    if (!stockService) {
      return res.status(500).json({
        success: false,
        message: 'Stock service not available'
      });
    }

    const stock = stockService.getStockBySymbol(symbol.toUpperCase());
    
    if (!stock) {
      return res.status(404).json({
        success: false,
        message: 'Stock not found'
      });
    }

    res.json({
      success: true,
      data: stock
    });
  } catch (error) {
    console.error('Error getting stock:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

const getStockHistory = async (req, res) => {
  try {
    const { symbol } = req.params;
    const { days = 30 } = req.query;

    if (!stockService) {
      return res.status(500).json({
        success: false,
        message: 'Stock service not available'
      });
    }

    const history = await stockService.getHistoricalData(symbol.toUpperCase(), parseInt(days));
    
    res.json({
      success: true,
      data: history
    });
  } catch (error) {
    console.error('Error getting stock history:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

const getStockInfo = async (req, res) => {
  try {
    const { symbol } = req.params;

    const result = await pool.query(
      'SELECT * FROM stocks WHERE symbol = $1',
      [symbol.toUpperCase()]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Stock not found'
      });
    }

    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error getting stock info:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

module.exports = {
  getAllStocks,
  getStockBySymbol,
  getStockHistory,
  getStockInfo,
  setStockService
};