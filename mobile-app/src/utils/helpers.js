export const formatCurrency = (amount, currency = 'USD') => {
  if (typeof amount !== 'number') {
    amount = parseFloat(amount) || 0;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

export const formatNumber = (number, decimals = 2) => {
  if (typeof number !== 'number') {
    number = parseFloat(number) || 0;
  }

  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(number);
};

export const formatPercent = (percent, decimals = 2) => {
  if (typeof percent !== 'number') {
    percent = parseFloat(percent) || 0;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(percent / 100);
};

export const formatPriceChange = (change, changePercent, decimals = 2) => {
  const sign = change >= 0 ? '+' : '';
  const formattedChange = formatNumber(Math.abs(change), decimals);
  const formattedPercent = formatPercent(Math.abs(changePercent), decimals);
  
  return `${sign}${formattedChange} (${sign}${formattedPercent})`;
};

export const getChangeColor = (change) => {
  if (change > 0) return '#4CAF50'; // Green
  if (change < 0) return '#F44336'; // Red
  return '#9E9E9E'; // Gray
};

export const truncateText = (text, maxLength) => {
  if (!text || text.length <= maxLength) return text;
  return `${text.substring(0, maxLength)}...`;
};

export const formatDate = (dateString) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
};

export const formatDateShort = (dateString) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
};

export const calculateProfitLoss = (currentPrice, averagePrice, quantity) => {
  const currentValue = currentPrice * quantity;
  const totalCost = averagePrice * quantity;
  const profitLoss = currentValue - totalCost;
  const profitLossPercent = (profitLoss / totalCost) * 100;
  
  return {
    profitLoss,
    profitLossPercent,
    currentValue,
    totalCost
  };
};

export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password) => {
  return password && password.length >= 6;
};

export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};