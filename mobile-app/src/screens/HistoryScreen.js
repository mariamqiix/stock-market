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
import { useFocusEffect } from '@react-navigation/native';
import { apiService } from '../services/api';
import { socketService } from '../services/socket';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency, formatDate, getChangeColor } from '../utils/helpers';
import { spacing, borderRadius, shadows } from '../theme/styles';

export default function HistoryScreen({ navigation }) {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const { theme } = useTheme();

  const styles = createStyles(theme);

  useEffect(() => {
    fetchTransactions();
    
    
    const handleTransactionUpdate = (transaction) => {
      console.log('History: Received new transaction:', transaction);
      
      setTransactions(prev => {
        
        const exists = prev.some(t => 
          t.stock_symbol === transaction.stock_symbol && 
          t.transaction_type === transaction.type &&
          Math.abs(new Date(t.created_at) - new Date()) < 5000 
        );
        
        if (!exists) {
          const formattedTransaction = {
            ...transaction,
            stock_symbol: transaction.stock_symbol,
            transaction_type: transaction.type,
            created_at: new Date().toISOString(),
            total_amount: transaction.total_amount
          };
          return [formattedTransaction, ...prev];
        }
        return prev;
      });
    };

    
    socketService.onTransactionUpdate(handleTransactionUpdate);
    
    return () => {
      
      socketService.off('transactionUpdate', handleTransactionUpdate);
    };
  }, []);

  
  useFocusEffect(
    React.useCallback(() => {
      console.log('🔄 HistoryScreen focused - refetching transaction history');
      setPage(1);
      setHasMore(true);
      setLoading(true);
      fetchTransactions(1, false); 
      return () => {
        console.log('🔄 HistoryScreen unfocused');
      };
    }, [])
  );

  const fetchTransactions = async (pageNumber = 1, refresh = false) => {
    try {
      console.log('🔄 Fetching transactions, page:', pageNumber, 'refresh:', refresh);
      
      if (!refresh && pageNumber === 1) {
        setLoading(true);
        
        setTransactions([]);
      }

      const response = await apiService.getTransactionHistory(pageNumber, 20);
      
      if (response.success) {
        const newTransactions = response.data || [];
        console.log('✅ Transactions fetched successfully, count:', newTransactions.length);
        
        if (pageNumber === 1) {
          setTransactions(newTransactions);
        } else {
          setTransactions(prev => [...prev, ...newTransactions]);
        }
        
        setHasMore(newTransactions.length === 20);
        setPage(pageNumber);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setPage(1);
    setHasMore(true);
    fetchTransactions(1, true);
  }, []);

  const loadMore = () => {
    if (!loading && hasMore) {
      fetchTransactions(page + 1);
    }
  };

  const handleTransactionPress = (transaction) => {
    navigation.navigate('StockDetail', { symbol: transaction.stock_symbol });
  };

  const renderTransaction = ({ item }) => {
    const isBuy = item.transaction_type === 'BUY';
    const typeColor = isBuy ? '#4CAF50' : '#F44336';
    const typeIcon = isBuy ? 'arrow-up' : 'arrow-down';

    return (
      <TouchableOpacity
        style={styles.transactionCard}
        onPress={() => handleTransactionPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.transactionHeader}>
          <View style={styles.transactionLeft}>
            <View style={[styles.typeIndicator, { backgroundColor: typeColor }]}>
              <Ionicons name={typeIcon} size={16} color="#fff" />
            </View>
            <View style={styles.transactionInfo}>
              <Text style={styles.stockSymbol}>{item.stock_symbol}</Text>
              <Text style={styles.companyName}>{item.company_name}</Text>
            </View>
          </View>
          <View style={styles.transactionRight}>
            <Text style={[styles.transactionType, { color: typeColor }]}>
              {item.transaction_type}
            </Text>
            <Text style={styles.timestamp}>
              {formatDate(item.timestamp)}
            </Text>
          </View>
        </View>

        <View style={styles.transactionDetails}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Quantity</Text>
            <Text style={styles.detailValue}>{item.quantity} shares</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Price</Text>
            <Text style={styles.detailValue}>{formatCurrency(item.price)}</Text>
          </View>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Total</Text>
            <Text style={[styles.detailValue, styles.totalAmount]}>
              {formatCurrency(item.total_amount)}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderFooter = () => {
    if (!loading) return null;
    
    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color={theme.primary} />
      </View>
    );
  };

  const renderEmptyComponent = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="receipt-outline" size={80} color={theme.onSurface} />
      <Text style={styles.emptyTitle}>No Transactions</Text>
      <Text style={styles.emptyText}>
        Your trading history will appear here once you start buying and selling stocks
      </Text>
      <TouchableOpacity
        style={styles.exploreButton}
        onPress={() => navigation.navigate('Home')}
      >
        <Text style={styles.exploreButtonText}>Start Trading</Text>
      </TouchableOpacity>
    </View>
  );

  if (loading && transactions.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={styles.loadingText}>Loading transaction history...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Transaction History</Text>
        <Text style={styles.headerSubtitle}>
          {transactions.length} transactions
        </Text>
      </View>

      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={renderEmptyComponent}
        ListFooterComponent={renderFooter}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.1}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={transactions.length === 0 ? styles.emptyList : styles.listContent}
      />
    </View>
  );
}

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.lg,
    fontSize: 16,
    color: theme.onSurface,
  },
  header: {
    backgroundColor: theme.surface,
    padding: spacing.xl,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: theme.onSurface + '20',
    ...shadows.small,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.onSurface,
  },
  headerSubtitle: {
    fontSize: 14,
    color: theme.onSurface,
    opacity: 0.7,
    marginTop: 2,
  },
  transactionCard: {
    backgroundColor: theme.surface,
    marginHorizontal: spacing.xl,
    marginVertical: spacing.sm,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    ...shadows.medium,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  typeIndicator: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.lg,
  },
  transactionInfo: {
    flex: 1,
  },
  stockSymbol: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.onSurface,
  },
  companyName: {
    fontSize: 14,
    color: theme.onSurface,
    opacity: 0.7,
    marginTop: 2,
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionType: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  timestamp: {
    fontSize: 12,
    color: theme.onSurface,
    opacity: 0.6,
  },
  transactionDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: theme.onSurface + '20',
  },
  detailItem: {
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: theme.onSurface,
    opacity: 0.6,
    marginBottom: spacing.xs,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.onSurface,
  },
  totalAmount: {
    fontWeight: 'bold',
  },
  loadingFooter: {
    paddingVertical: spacing.xl,
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.onSurface,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  emptyText: {
    fontSize: 16,
    color: theme.onSurface,
    opacity: 0.7,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.xxl,
  },
  exploreButton: {
    backgroundColor: theme.primary,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.lg,
    borderRadius: 25,
    ...shadows.medium,
  },
  exploreButtonText: {
    color: theme.onPrimary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyList: {
    flexGrow: 1,
  },
  listContent: {
    paddingBottom: spacing.xl,
  },
});