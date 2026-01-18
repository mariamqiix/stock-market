import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { apiService } from '../services/api';
import { socketService } from '../services/socket';
import { useStock } from '../context/StockContext';
import { formatCurrency, getChangeColor } from '../utils/helpers';

export default function PortfolioSummary({ refreshKey = 0 }) {
  const [portfolioData, setPortfolioData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { stocks } = useStock();
  const navigation = useNavigation();

  useEffect(() => {
    fetchPortfolioSummary();


    const handlePortfolioUpdate = (data) => {
      console.log('Received portfolio update:', data);
      setPortfolioData(data);
    };

    const handleWalletUpdate = (data) => {
      console.log('Received wallet update:', data);

      fetchPortfolioSummary();
    };

    const handleTransactionUpdate = (data) => {
      console.log('Received transaction update:', data);

      fetchPortfolioSummary();
    };


    socketService.onPortfolioUpdate(handlePortfolioUpdate);
    socketService.onWalletUpdate(handleWalletUpdate);
    socketService.onTransactionUpdate(handleTransactionUpdate);

    return () => {

      socketService.off('portfolioUpdate', handlePortfolioUpdate);
      socketService.off('walletUpdate', handleWalletUpdate);
      socketService.off('transactionUpdate', handleTransactionUpdate);
    };
  }, []);


  useEffect(() => {
    if (refreshKey > 0) {
      console.log('🔄 PortfolioSummary: Refresh triggered by navigation, key:', refreshKey);
      setLoading(true);
      fetchPortfolioSummary();
    }
  }, [refreshKey]);


  useEffect(() => {
    if (portfolioData && stocks.length > 0) {
      calculateRealTimePortfolioValue();
    }
  }, [stocks, portfolioData]);

  const calculateRealTimePortfolioValue = () => {
    if (!portfolioData || !portfolioData.holdings) return;

    let newCurrentValue = portfolioData.cash_balance;
    let newTotalProfitLoss = 0;


    portfolioData.holdings.forEach(holding => {
      const currentStock = stocks.find(s => s.symbol === holding.stock_symbol);
      const currentPrice = currentStock ? currentStock.price : holding.average_price;
      const holdingCurrentValue = holding.quantity * currentPrice;
      const holdingCostBasis = holding.quantity * holding.average_price;

      newCurrentValue += holdingCurrentValue;
      newTotalProfitLoss += (holdingCurrentValue - holdingCostBasis);
    });

    const newTotalProfitLossPercent = portfolioData.total_invested > 0
      ? (newTotalProfitLoss / portfolioData.total_invested) * 100
      : 0;


    setPortfolioData(prev => ({
      ...prev,
      total_portfolio_value: newCurrentValue,
      total_profit_loss: newTotalProfitLoss,
      total_profit_loss_percent: newTotalProfitLossPercent
    }));
  };

  const fetchPortfolioSummary = async () => {
    try {
      console.log('🔄 Fetching portfolio summary...');
      setLoading(true);


      setPortfolioData(null);

      const response = await apiService.getPortfolioSummary();
      if (response.success) {
        console.log('✅ Portfolio summary fetched successfully:', response.data);
        setPortfolioData(response.data);
      } else {
        console.error('❌ Portfolio summary error:', response.message);
        setPortfolioData(null);
      }
    } catch (error) {
      console.error('❌ Error fetching portfolio summary:', error);
      setPortfolioData(null);
    } finally {
      setLoading(false);
    }
  };

  const handlePortfolioPress = () => {
    navigation.navigate('Wallet');
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="small" color="#667eea" />
      </View>
    );
  }

  if (!portfolioData) {
    return (
      <TouchableOpacity onPress={handlePortfolioPress} activeOpacity={0.8}>
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          style={styles.container}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Portfolio Value</Text>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
          </View>

          <Text style={styles.totalValue}>
            {formatCurrency(0)}
          </Text>

          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Cash</Text>
              <Text style={styles.statValue}>--</Text>
            </View>

            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Today's Change</Text>
              <Text style={[styles.statValue, { color: '#fff' }]}>--</Text>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  const profitLossColor = getChangeColor(portfolioData.total_profit_loss);
  const isPositive = portfolioData.total_profit_loss >= 0;

  return (
    <TouchableOpacity onPress={handlePortfolioPress} activeOpacity={0.8}>
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.container}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Portfolio Value</Text>
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </View>

        <Text style={styles.totalValue}>
          {formatCurrency(portfolioData.total_portfolio_value)}
        </Text>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Cash</Text>
            <Text style={styles.statValue}>
              {formatCurrency(portfolioData.cash_balance)}
            </Text>
          </View>

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Invested</Text>
            <Text style={styles.statValue}>
              {formatCurrency(portfolioData.total_invested)}
            </Text>
          </View>

          <View style={styles.statItem}>
            <Text style={styles.statLabel}>P&L</Text>
            <View style={styles.profitLossContainer}>
              <Ionicons
                name={isPositive ? 'trending-up' : 'trending-down'}
                size={14}
                color="#fff"
                style={styles.trendIcon}
              />
              <Text style={styles.statValue}>
                {formatCurrency(Math.abs(portfolioData.total_profit_loss))}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.holdingsInfo}>
          <Text style={styles.holdingsText}>
            {portfolioData.total_holdings} Holdings
          </Text>
          {portfolioData.total_profit_loss_percent !== 0 && (
            <Text style={styles.percentageText}>
              {isPositive ? '+' : ''}{portfolioData.total_profit_loss_percent.toFixed(2)}%
            </Text>
          )}
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  container: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
  },
  totalValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.7,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  profitLossContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trendIcon: {
    marginRight: 2,
  },
  holdingsInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  holdingsText: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
  },
  percentageText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});