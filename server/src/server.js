const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const stockRoutes = require('./routes/stocks');
const walletRoutes = require('./routes/wallet');
const tradeRoutes = require('./routes/trades');
const StockService = require('./services/StockService');
const { verifyToken } = require('./middleware/auth');
const { setStockService: setStockServiceForStocks } = require('./controllers/stockController');
const { setStockService: setStockServiceForWallet } = require('./controllers/walletController');
const { setIo } = require('./controllers/tradeController');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Rate limiting
const limiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 500 // limit each IP to 500 requests per minute
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(limiter);

// Routes
app.use('/auth', authRoutes);
app.use('/api/stocks', stockRoutes);
app.use('/api/wallet', verifyToken, walletRoutes);
app.use('/api/trades', verifyToken, tradeRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Initialize stock service and socket connections
const stockService = new StockService(io);

// Set stock service for controllers that need it
setStockServiceForStocks(stockService);
setStockServiceForWallet(stockService);
setIo(io);

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  // Send current stock data immediately
  socket.emit('initialStockData', stockService.getCurrentStocks());
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Start the server
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Stock data updates starting...`);
  stockService.startRealTimeUpdates();
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    stockService.stopRealTimeUpdates();
  });
});

module.exports = { app, server, io };