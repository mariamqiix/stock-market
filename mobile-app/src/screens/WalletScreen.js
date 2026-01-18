import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { apiService } from '../services/api';
import { socketService } from '../services/socket';
import { useStock } from '../context/StockContext';
import { formatCurrency, getChangeColor, calculateProfitLoss } from '../utils/helpers';

export default function WalletScreen({ navigation }) {
  const [portfolioData, setPortfolioData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { stocks } = useStock();

  useEffect(() => {
    fetchPortfolio();


    const handlePortfolioUpdate = (data) => {
      console.log('Wallet: Received portfolio update:', data);

      const updatedData = {
        ...data,
        balance: data.cash_balance
      };
      setPortfolioData(updatedData);
    };

    const handleWalletUpdate = (data) => {
      console.log('Wallet: Received wallet update:', data);
      fetchPortfolio();
    };

    const handleTransactionUpdate = (transaction) => {
      console.log('Wallet: Received transaction update:', transaction);
      fetchPortfolio();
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


  useFocusEffect(
    React.useCallback(() => {
      console.log('🔄 WalletScreen focused - refetching portfolio data');
      setLoading(true);
      fetchPortfolio();
      return () => {
        console.log('🔄 WalletScreen unfocused');
      };
    }, [])
  );


  useEffect(() => {
    if (portfolioData && stocks.length > 0 && portfolioData.holdings) {
      calculateRealTimePortfolioValues();
    }
  }, [stocks, portfolioData]);

  const calculateRealTimePortfolioValues = () => {
    if (!portfolioData || !portfolioData.holdings) return;

    let newTotalPortfolioValue = portfolioData.balance || 0;
    let newTotalProfitLoss = 0;
    const totalInvested = portfolioData.total_invested || 0;


    const updatedHoldings = portfolioData.holdings.map(holding => {
      const currentStock = stocks.find(s => s.symbol === holding.stock_symbol);
      const currentPrice = currentStock ? currentStock.price : holding.average_price;
      const currentValue = holding.quantity * currentPrice;
      const totalCost = holding.quantity * holding.average_price;
      const profitLoss = currentValue - totalCost;
      const profitLossPercent = totalCost > 0 ? (profitLoss / totalCost) * 100 : 0;

      newTotalPortfolioValue += currentValue;
      newTotalProfitLoss += profitLoss;

      return {
        ...holding,
        current_price: currentPrice,
        current_value: currentValue,
        total_cost: totalCost,
        profit_loss: profitLoss,
        profit_loss_percent: profitLossPercent
      };
    });

    const newTotalProfitLossPercent = totalInvested > 0
      ? (newTotalProfitLoss / totalInvested) * 100
      : 0;


    setPortfolioData(prev => ({
      ...prev,
      total_portfolio_value: newTotalPortfolioValue,
      total_profit_loss: newTotalProfitLoss,
      total_profit_loss_percent: newTotalProfitLossPercent,
      holdings: updatedHoldings
    }));
  };

  const fetchPortfolio = async () => {
    try {
      console.log('🔄 Fetching wallet portfolio data...');


      setPortfolioData(null);

      const response = await apiService.getPortfolio();
      if (response.success) {
        console.log('✅ Wallet portfolio fetched successfully:', response.data);
        setPortfolioData(response.data);
      } else {
        console.error('❌ Wallet portfolio error:', response.message);
      }
    } catch (error) {
      console.error('❌ Error fetching wallet portfolio:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    fetchPortfolio().then(() => setRefreshing(false));
  }, []);

  const handleHoldingPress = (holding) => {
    navigation.navigate('StockDetail', { symbol: holding.stock_symbol });
  };

  const renderHolding = ({ item }) => {
    const profitLossColor = getChangeColor(item.profit_loss);
    const isPositive = item.profit_loss >= 0;

    return (
      <TouchableOpacity
        style={styles.holdingCard}
        onPress={() => handleHoldingPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.holdingHeader}>
          <View>
            <Text style={styles.holdingSymbol}>{item.stock_symbol}</Text>
            <Text style={styles.holdingCompany}>{item.company_name}</Text>
          </View>
          <View style={styles.holdingRight}>
            <Text style={styles.holdingValue}>
              {formatCurrency(item.current_value)}
            </Text>
            <View style={[styles.profitLossContainer, { backgroundColor: profitLossColor + '20' }]}>
              <Ionicons
                name={isPositive ? 'trending-up' : 'trending-down'}
                size={14}
                color={profitLossColor}
              />
              <Text style={[styles.profitLoss, { color: profitLossColor }]}>
                {formatCurrency(Math.abs(item.profit_loss))}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.holdingDetails}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Shares</Text>
            <Text style={styles.detailValue}>{item.quantity}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Avg Price</Text>
            <Text style={styles.detailValue}>{formatCurrency(item.average_price)}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Current</Text>
            <Text style={styles.detailValue}>{formatCurrency(item.current_price)}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Return</Text>
            <Text style={[styles.detailValue, { color: profitLossColor }]}>
              {item.profit_loss_percent.toFixed(2)}%
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderHeader = () => {
    if (!portfolioData) return null;

    const totalProfitLossColor = getChangeColor(portfolioData.total_profit_loss || 0);
    const isPositivePL = (portfolioData.total_profit_loss || 0) >= 0;

    return (
      <View>
        {/* Portfolio Summary */}
        <LinearGradient
          colors={['#667eea', '#764ba2']}
          style={styles.summaryCard}
        >
          <Text style={styles.summaryTitle}>Portfolio Value</Text>
          <Text style={styles.totalValue}>
            {formatCurrency(portfolioData.total_portfolio_value)}
          </Text>

          <View style={styles.summaryStats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Cash Balance</Text>
              <Text style={styles.statValue}>
                {formatCurrency(portfolioData.balance)}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Total Invested</Text>
              <Text style={styles.statValue}>
                {formatCurrency(portfolioData.total_invested)}
              </Text>
            </View>
          </View>

          {portfolioData.total_profit_loss !== 0 && (
            <View style={styles.profitLossSection}>
              <View style={styles.profitLossHeader}>
                <Ionicons
                  name={isPositivePL ? 'trending-up' : 'trending-down'}
                  size={20}
                  color="#fff"
                />
                <Text style={styles.totalProfitLoss}>
                  {formatCurrency(Math.abs(portfolioData.total_profit_loss || 0))}
                </Text>
              </View>
              <Text style={styles.profitLossPercent}>
                {portfolioData.total_profit_loss_percent?.toFixed(2) || '0.00'}% Total Return
              </Text>
            </View>
          )}
        </LinearGradient>

        {/* Holdings Header */}
        <View style={styles.holdingsHeader}>
          <Text style={styles.holdingsTitle}>Holdings</Text>
          <Text style={styles.holdingsCount}>
            {portfolioData.holdings?.length || 0} positions
          </Text>
        </View>
      </View>
    );
  };

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="briefcase-outline" size={80} color="#ccc" />
      <Text style={styles.emptyTitle}>No Holdings</Text>
      <Text style={styles.emptyText}>
        Start investing by buying your first stock from the dashboard
      </Text>
      <TouchableOpacity
        style={styles.exploreButton}
        onPress={() => navigation.navigate('Dashboard')}
      >
        <Text style={styles.exploreButtonText}>Explore Stocks</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Loading portfolio...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={portfolioData?.holdings || []}
        renderItem={renderHolding}
        keyExtractor={(item) => item.stock_symbol}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmptyComponent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={portfolioData?.holdings?.length === 0 ? styles.emptyList : styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  summaryCard: {
    margin: 20,
    padding: 25,
    borderRadius: 16,
  },
  summaryTitle: {
    fontSize: 16,
    color: '#fff',
    opacity: 0.9,
    marginBottom: 10,
  },
  totalValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statItem: {
    flex: 1,
  },
  statLabel: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
    marginBottom: 5,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  profitLossSection: {
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    paddingTop: 15,
  },
  profitLossHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  totalProfitLoss: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 8,
  },
  profitLossPercent: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
  },
  holdingsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  holdingsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  holdingsCount: {
    fontSize: 14,
    color: '#666',
  },
  holdingCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 6,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  holdingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  holdingSymbol: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  holdingCompany: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  holdingRight: {
    alignItems: 'flex-end',
  },
  holdingValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  profitLossContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  profitLoss: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 2,
  },
  holdingDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  detailItem: {
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30,
  },
  exploreButton: {
    backgroundColor: '#667eea',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  exploreButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyList: {
    flexGrow: 1,
  },
  listContent: {
    paddingBottom: 20,
  },
});