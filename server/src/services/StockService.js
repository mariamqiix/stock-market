const axios = require('axios');
const pool = require('../db/database');

class StockService {
  constructor(io) {
    this.io = io;
    this.currentStocks = new Map();
    this.updateInterval = null;
    this.mockApiUrl = process.env.MOCK_STOCK_API_URL;
    
    
    this.watchedStocks = [
      'AAPL', 'MSFT', 'GOOG', 'AMZN', 'META',
      'TSLA', 'NVDA', 'NFLX', 'AMD', 'INTC',
      'IBM', 'ORCL', 'BABA', 'JPM', 'BAC',
      'V', 'MA', 'WMT', 'DIS', 'KO'
    ];

    
    this.initializeMockData();
  }

  initializeMockData() {
    this.watchedStocks.forEach(symbol => {
      this.currentStocks.set(symbol, {
        symbol,
        price: Math.random() * 500 + 50, 
        previousPrice: 0,
        change: 0,
        changePercent: 0,
        volume: Math.floor(Math.random() * 10000000),
        timestamp: new Date().toISOString()
      });
    });
  }

  async fetchStockData() {
    try {
      
      
      const promises = this.watchedStocks.map(async (symbol) => {
        try {
          
          const currentStock = this.currentStocks.get(symbol);
          const previousPrice = currentStock.price;
          
          
          const changePercent = (Math.random() - 0.5) * 0.1; 
          const newPrice = previousPrice * (1 + changePercent);
          const change = newPrice - previousPrice;
          
          const stockData = {
            symbol,
            price: Math.round(newPrice * 100) / 100,
            previousPrice,
            change: Math.round(change * 100) / 100,
            changePercent: Math.round(changePercent * 10000) / 100,
            volume: Math.floor(Math.random() * 10000000),
            timestamp: new Date().toISOString()
          };

          this.currentStocks.set(symbol, stockData);
          
          
          await this.storePriceHistory(symbol, stockData.price);
          
          return stockData;
        } catch (error) {
          console.error(`Error fetching data for ${symbol}:`, error.message);
          return this.currentStocks.get(symbol);
        }
      });

      const stocksData = await Promise.all(promises);
      return stocksData;
    } catch (error) {
      console.error('Error fetching stock data:', error);
      return Array.from(this.currentStocks.values());
    }
  }

  async storePriceHistory(symbol, price) {
    try {
      await pool.query(
        'INSERT INTO price_history (stock_symbol, price) VALUES ($1, $2)',
        [symbol, price]
      );
    } catch (error) {
      
      if (!this.memoryHistory) {
        this.memoryHistory = new Map();
      }
      if (!this.memoryHistory.has(symbol)) {
        this.memoryHistory.set(symbol, []);
      }
      this.memoryHistory.get(symbol).push({
        price,
        timestamp: new Date().toISOString()
      });
      
      const history = this.memoryHistory.get(symbol);
      if (history.length > 100) {
        this.memoryHistory.set(symbol, history.slice(-100));
      }
    }
  }

  async getHistoricalData(symbol, days = 30) {
    try {
      const result = await pool.query(
        `SELECT price, timestamp 
         FROM price_history 
         WHERE stock_symbol = $1 
           AND timestamp >= NOW() - INTERVAL '${days} days'
         ORDER BY timestamp ASC`,
        [symbol]
      );

      return result.rows;
    } catch (error) {
      
      if (this.memoryHistory && this.memoryHistory.has(symbol)) {
        const history = this.memoryHistory.get(symbol);
        const cutoffTime = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        return history.filter(item => new Date(item.timestamp) >= cutoffTime);
      }
      
      
      const sampleData = [];
      const currentStock = this.currentStocks.get(symbol);
      if (currentStock) {
        const basePrice = currentStock.price;
        for (let i = days; i >= 0; i--) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          const variance = (Math.random() - 0.5) * 0.1; 
          const price = basePrice * (1 + variance);
          sampleData.push({
            price: Math.round(price * 100) / 100,
            timestamp: date.toISOString()
          });
        }
      }
      
      return sampleData;
    }
  }

  startRealTimeUpdates() {
    
    this.updateInterval = setInterval(async () => {
      try {
        const stocksData = await this.fetchStockData();
        
        
        this.io.emit('stockUpdate', stocksData);
        
        console.log(`📊 Stock data updated at ${new Date().toISOString()}`);
      } catch (error) {
        console.error('Error in real-time update:', error);
      }
    }, 200);
  }

  stopRealTimeUpdates() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
  }

  getCurrentStocks() {
    return Array.from(this.currentStocks.values());
  }

  getStockBySymbol(symbol) {
    return this.currentStocks.get(symbol);
  }
}

module.exports = StockService;