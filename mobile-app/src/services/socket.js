import { io } from 'socket.io-client';


const SOCKET_URL = 'http://172.24.243.61:3000';

class SocketService {
  constructor() {
    this.socket = null;
  }

  connect() {
    if (this.socket?.connected) {
      return;
    }

    this.socket = io(SOCKET_URL, {
      transports: ['websocket'],
      upgrade: true,
    });

    this.socket.on('connect', () => {
      console.log('Socket.IO connected');
    });

    this.socket.on('disconnect', () => {
      console.log('Socket.IO disconnected');
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket.IO connection error:', error);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  onConnect(callback) {
    if (this.socket) {
      this.socket.on('connect', callback);
    }
  }

  onDisconnect(callback) {
    if (this.socket) {
      this.socket.on('disconnect', callback);
    }
  }

  onStockUpdate(callback) {
    if (this.socket) {
      this.socket.on('stockUpdate', callback);
    }
  }

  onInitialStockData(callback) {
    if (this.socket) {
      this.socket.on('initialStockData', callback);
    }
  }

  onPortfolioUpdate(callback) {
    if (this.socket) {
      this.socket.on('portfolioUpdate', callback);
    }
  }

  onWalletUpdate(callback) {
    if (this.socket) {
      this.socket.on('walletUpdate', callback);
    }
  }

  onTransactionUpdate(callback) {
    if (this.socket) {
      this.socket.on('transactionUpdate', callback);
    }
  }

  onHoldingUpdate(callback) {
    if (this.socket) {
      this.socket.on('holdingUpdate', callback);
    }
  }

  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  authenticateUser(token) {
    if (this.socket) {
      this.socket.emit('authenticate', { token });
    }
  }

  isConnected() {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();