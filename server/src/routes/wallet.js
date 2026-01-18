const express = require('express');
const router = express.Router();
const { 
  getPortfolio, 
  getPortfolioSummary,
  getHolding 
} = require('../controllers/walletController');


router.get('/portfolio', getPortfolio);


router.get('/summary', getPortfolioSummary);


router.get('/holdings/:symbol', getHolding);

module.exports = router;