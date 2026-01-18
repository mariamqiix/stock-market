import axios from 'axios';


const BASE_URL = 'http://172.24.243.61:3000';

class ApiService {
  constructor() {
    this.api = axios.create({
      baseURL: BASE_URL,
      timeout: 10000,
    });

    this.cache = new Map();
    this.pendingRequests = new Map();

    this.api.interceptors.request.use(
      (config) => {
        if (this.authToken) {
          config.headers.Authorization = `Bearer ${this.authToken}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.api.interceptors.response.use(
      (response) => response.data,
      (error) => {
        if (error.response?.status === 401) {
          this.setAuthToken(null);
        }
        return Promise.reject(error);
      }
    );
  }

  setAuthToken(token) {
    this.authToken = token;
  }

  getCacheKey(url, params = {}) {
    return `${url}?${JSON.stringify(params)}`;
  }

  getFromCache(key, maxAge = 30000) {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < maxAge) {
      return cached.data;
    }
    return null;
  }

  setCache(key, data) {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  async cachedRequest(method, url, config = {}, cacheTime = 30000) {
    const cacheKey = this.getCacheKey(url, config.params);
    const cached = this.getFromCache(cacheKey, cacheTime);
    if (cached) {
      return cached;
    }

    if (this.pendingRequests.has(cacheKey)) {
      return this.pendingRequests.get(cacheKey);
    }

    const requestPromise = this.api[method](url, config)
      .then(response => {
        this.setCache(cacheKey, response);
        this.pendingRequests.delete(cacheKey);
        return response;
      })
      .catch(error => {
        this.pendingRequests.delete(cacheKey);
        throw error;
      });

    this.pendingRequests.set(cacheKey, requestPromise);
    return requestPromise;
  }

  async login(email, password) {
    return this.api.post('/auth/login', { email, password });
  }

  async register(username, email, password) {
    return this.api.post('/auth/register', { username, email, password });
  }

  async getProfile() {
    return this.api.get('/auth/profile');
  }

  async getAllStocks() {
    return this.cachedRequest('get', '/api/stocks', {}, 10000); 
  }

  async getStock(symbol) {
    return this.cachedRequest('get', `/api/stocks/${symbol}`, {}, 5000);
  }

  async getStockHistory(symbol, days = 30) {
    return this.cachedRequest('get', `/api/stocks/${symbol}/history`, { params: { days } }, 60000); 
  }

  async getStockInfo(symbol) {
    return this.cachedRequest('get', `/api/stocks/${symbol}/info`, {}, 60000); 
  }

  async buyStock(stockSymbol, quantity, price) {
    const result = await this.api.post('/api/trades/buy', {
      stock_symbol: stockSymbol,
      quantity,
      price
    });
    this.clearCache();
    return result;
  }

  async sellStock(stockSymbol, quantity, price) {
    const result = await this.api.post('/api/trades/sell', {
      stock_symbol: stockSymbol,
      quantity,
      price
    });
    this.clearCache();
    return result;
  }

  async getTransactionHistory(page = 1, limit = 50, stockSymbol = null) {
    const params = { page, limit };
    if (stockSymbol) {
      params.stock_symbol = stockSymbol;
    }
    
    return this.api.get('/api/trades/history', { params });
  }

  async getPortfolio() {
    return this.cachedRequest('get', '/api/wallet/portfolio', {}, 10000);
  }

  async getPortfolioSummary() {
    return this.cachedRequest('get', '/api/wallet/summary', {}, 10000); 
  }

  async getHolding(symbol) {
    return this.cachedRequest('get', `/api/wallet/holdings/${symbol}`, {}, 10000); 
  }

  clearCache() {
    this.cache.clear();
    this.pendingRequests.clear();
  }
}

export const apiService = new ApiService();