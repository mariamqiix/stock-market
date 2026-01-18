# Stock Market Simulation App

A real-time stock market simulation application built with Node.js + Express backend and Expo React Native frontend.

## Features

- **Real-time Stock Data**: Updates 5 times per second via WebSockets
- **User Authentication**: JWT-based login/signup system
- **Virtual Trading**: Buy/sell stocks with $1,000,000 starting balance
- **Portfolio Management**: Track holdings, profit/loss, and performance
- **Historical Charts**: Visualize stock price history
- **Transaction History**: Complete record of all trades
- **20 Monitored Stocks**: AAPL, MSFT, GOOG, AMZN, META, TSLA, NVDA, NFLX, AMD, INTC, IBM, ORCL, BABA, JPM, BAC, V, MA, WMT, DIS, KO

## Tech Stack

### Backend
- **Node.js + Express**: REST API server
- **Socket.IO**: Real-time WebSocket communication
- **PostgreSQL**: Database for users, transactions, and price history
- **JWT**: Authentication tokens
- **bcrypt**: Password hashing

### Frontend (Mobile App)
- **Expo React Native**: Cross-platform mobile app
- **React Navigation**: Navigation stack and tabs
- **Provider Pattern**: State management using Context API
- **react-native-chart-kit**: Charts and visualizations
- **Socket.IO Client**: Real-time data updates

## Project Structure

```
stock-market/
├── server/                 # Backend API
│   ├── src/
│   │   ├── controllers/    # Route handlers
│   │   ├── routes/         # API routes
│   │   ├── middleware/     # Auth middleware
│   │   ├── services/       # Business logic
│   │   ├── db/            # Database config & schema
│   │   └── server.js      # Main server file
│   ├── package.json
│   └── .env
│
└── mobile-app/            # Expo React Native app
    ├── src/
    │   ├── components/    # Reusable UI components
    │   ├── screens/       # App screens
    │   ├── context/       # State management
    │   ├── services/      # API & socket services
    │   ├── navigation/    # Navigation setup
    │   └── utils/         # Helper functions
    ├── App.js
    └── package.json
```

## Setup Instructions

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- Expo CLI
- Android Studio / Xcode (for simulators)
- Expo Go app (for testing on real devices)

### Database Setup
1. Install PostgreSQL and create a database:
   ```sql
   CREATE DATABASE stock_sim;
   ```

2. Update the database credentials in `server/.env`:
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=stock_sim
   DB_USER=postgres
   DB_PASSWORD=your_password
   ```

### Backend Setup
1. Navigate to the server directory:
   ```bash
   cd server
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Initialize the database:
   ```bash
   node -e "require('./src/db/init').initializeDatabase()"
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

The server will start on http://localhost:3000

### Frontend Setup
1. Navigate to the mobile app directory:
   ```bash
   cd mobile-app
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Update the API URLs in these files to match your backend:
   - `src/services/api.js`
   - `src/services/socket.js`

4. Start the Expo development server:
   ```bash
   npm start
   ```

5. Use Expo Go app to scan the QR code or run on simulators:
   ```bash
   npm run android  # For Android
   npm run ios      # For iOS (macOS only)
   ```

## API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `GET /auth/profile` - Get user profile (protected)

### Stocks
- `GET /api/stocks` - Get all current stock prices
- `GET /api/stocks/:symbol` - Get specific stock data
- `GET /api/stocks/:symbol/history` - Get historical prices
- `GET /api/stocks/:symbol/info` - Get stock information

### Trading
- `POST /api/trades/buy` - Buy stocks (protected)
- `POST /api/trades/sell` - Sell stocks (protected)
- `GET /api/trades/history` - Get transaction history (protected)

### Wallet
- `GET /api/wallet/portfolio` - Get full portfolio (protected)
- `GET /api/wallet/summary` - Get portfolio summary (protected)
- `GET /api/wallet/holdings/:symbol` - Get specific holding (protected)

## WebSocket Events

### Client → Server
- `connect` - Connect to real-time updates

### Server → Client
- `initialStockData` - Initial stock prices on connect
- `stockUpdate` - Real-time price updates (5x/second)

## Database Schema

### Users
- Personal information and account balance

### Stocks
- Company information for the 20 monitored stocks

### Holdings
- User stock ownership with quantities and average prices

### Transactions
- Complete history of all buy/sell transactions

### Price History
- Historical price data for charting

## Development Features

- **Hot Reloading**: Both backend (nodemon) and frontend (Expo) support hot reloading
- **Error Handling**: Comprehensive error handling with user-friendly messages
- **Validation**: Input validation on both client and server side
- **Security**: JWT tokens, password hashing, and rate limiting
- **Real-time Updates**: Live stock price updates via WebSockets

## Environment Variables

Create a `.env` file in the server directory:

```env
PORT=3000
JWT_SECRET=your_super_secret_jwt_key_change_in_production
DB_HOST=localhost
DB_PORT=5432
DB_NAME=stock_sim
DB_USER=postgres
DB_PASSWORD=password
MOCK_STOCK_API_URL=https://learn.reboot01.com/api/content/root/public/subjects/mobile-dev/stock-market/resources/mock-stock-data-server/
```

## Testing

1. Register a new account in the mobile app
2. You'll start with $1,000,000 virtual money
3. Browse the 20 available stocks on the dashboard
4. Buy some stocks and watch your portfolio
5. View real-time price changes (updates 5x per second)
6. Sell stocks and check your transaction history
7. Monitor your profit/loss in the wallet

## Production Deployment

### Backend
- Use environment variables for production settings
- Set up proper database connection pooling
- Enable HTTPS
- Configure CORS properly
- Set up monitoring and logging

### Frontend
- Build production APK/IPA using Expo EAS Build
- Update API URLs to production endpoints
- Configure app store metadata

## License

This project is for educational purposes as part of the mobile development curriculum.