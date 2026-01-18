const express = require('express');
const router = express.Router();
const { 
  getAllStocks, 
  getStockBySymbol, 
  getStockHistory, 
  getStockInfo 
} = require('../controllers/stockController');


router.get('/', getAllStocks);


router.get('/:symbol', getStockBySymbol);


router.get('/:symbol/history', getStockHistory);


router.get('/:symbol/info', getStockInfo);

module.exports = router;