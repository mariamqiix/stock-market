const express = require('express');
const router = express.Router();
const { 
  buyStock, 
  sellStock, 
  getTransactionHistory 
} = require('../controllers/tradeController');


router.post('/buy', buyStock);


router.post('/sell', sellStock);


router.get('/history', getTransactionHistory);

module.exports = router;