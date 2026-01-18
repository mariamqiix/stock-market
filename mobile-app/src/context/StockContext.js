import React, { createContext, useContext, useEffect, useState } from 'react';
import { socketService } from '../services/socket';

const StockContext = createContext({});

export const useStock = () => {
  const context = useContext(StockContext);
  if (!context) {
    throw new Error('useStock must be used within a StockProvider');
  }
  return context;
};

export const StockProvider = ({ children }) => {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    initializeSocket();
    
    return () => {
      socketService.disconnect();
    };
  }, []);

  const initializeSocket = () => {
    socketService.connect();
    
    socketService.onConnect(() => {
      setConnected(true);
      console.log('Socket connected');
    });

    socketService.onDisconnect(() => {
      setConnected(false);
      console.log('Socket disconnected');
    });

    socketService.onStockUpdate((data) => {
      setStocks(data);
      setLoading(false);
    });

    socketService.onInitialStockData((data) => {
      setStocks(data);
      setLoading(false);
    });
  };

  const getStockBySymbol = (symbol) => {
    return stocks.find(stock => stock.symbol === symbol.toUpperCase());
  };

  const value = {
    stocks,
    loading,
    connected,
    getStockBySymbol
  };

  return (
    <StockContext.Provider value={value}>
      {children}
    </StockContext.Provider>
  );
};