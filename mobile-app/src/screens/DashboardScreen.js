import React, { useEffect, useState } from 'react';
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
import { useStock } from '../context/StockContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency, formatPriceChange, getChangeColor } from '../utils/helpers';
import { spacing, borderRadius, shadows } from '../theme/styles';
import StockCard from '../components/StockCard';
import PortfolioSummary from '../components/PortfolioSummary';

export default function DashboardScreen({ navigation }) {
  const { stocks, loading: stocksLoading, connected } = useStock();
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  const [portfolioRefreshKey, setPortfolioRefreshKey] = useState(0);

  const styles = createStyles(theme);

  
  useFocusEffect(
    React.useCallback(() => {
      console.log('🔄 DashboardScreen focused - triggering portfolio refresh');
      
      setPortfolioRefreshKey(prev => {
        const newKey = prev + 1;
        console.log('🔄 Portfolio refresh key updated to:', newKey);
        return newKey;
      });
      
      return () => {
        console.log('🔄 DashboardScreen unfocused');
      };
    }, [])
  );

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const handleStockPress = (stock) => {
    navigation.navigate('StockDetail', { symbol: stock.symbol });
  };

  const handleLogout = () => {
    logout();
  };

  const renderStockItem = ({ item }) => (
    <StockCard 
      stock={item} 
      onPress={() => handleStockPress(item)}
    />
  );

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <View>
          <Text style={styles.welcomeText}>Welcome back,</Text>
          <Text style={styles.usernameText}>{user?.username || 'Trader'}</Text>
        </View>
        <View style={styles.headerRight}>
          <View style={[styles.connectionStatus, { backgroundColor: connected ? '#4CAF50' : '#F44336' }]}>
            <Text style={styles.connectionText}>
              {connected ? 'LIVE' : 'OFFLINE'}
            </Text>
          </View>
          <TouchableOpacity 
            onPress={() => navigation.navigate('Settings')} 
            style={styles.settingsButton}
          >
            <Ionicons name="settings-outline" size={24} color={theme.onSurface} />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Ionicons name="log-out-outline" size={24} color={theme.onSurface} />
          </TouchableOpacity>
        </View>
      </View>
      
      <PortfolioSummary key={portfolioRefreshKey} refreshKey={portfolioRefreshKey} />
      
      <View style={styles.sectionHeader}>
        <View style={styles.marketOverviewContainer}>
          <View style={styles.marketOverviewHeader}>
            <Text style={styles.sectionTitle}>Market Overview</Text>
            <View style={styles.marketStats}>
              <View style={[styles.marketStatBadge, { backgroundColor: theme.primary + '20' }]}>
                <Ionicons name="trending-up" size={14} color={theme.primary} />
                <Text style={[styles.marketStatText, { color: theme.primary }]}>
                  {stocks.length} Stocks
                </Text>
              </View>
              <View style={[styles.marketStatBadge, { backgroundColor: connected ? '#4CAF5020' : '#F4433620' }]}>
                <View style={[styles.liveIndicator, { backgroundColor: connected ? '#4CAF50' : '#F44336' }]} />
                <Text style={[styles.marketStatText, { color: connected ? '#4CAF50' : '#F44336' }]}>
                  {connected ? 'Live Data' : 'Offline'}
                </Text>
              </View>
            </View>
          </View>
          <Text style={styles.sectionSubtitle}>
            Real-time updates • Refreshes every 200ms
          </Text>
        </View>
      </View>
    </View>
  );


  return (
    <View style={styles.container}>
      <FlatList
        data={stocks}
        renderItem={renderStockItem}
        keyExtractor={(item) => item.symbol}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={theme.primary}
            colors={[theme.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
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
    paddingTop: spacing.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    marginBottom: spacing.md,
    ...shadows.small,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 16,
    color: theme.onSurface,
  },
  usernameText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.onBackground,
    marginTop: 2,
  },
  connectionStatus: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginRight: spacing.md,
  },
  connectionText: {
    color: theme.onPrimary,
    fontSize: 12,
    fontWeight: 'bold',
  },
  settingsButton: {
    padding: spacing.sm,
    marginRight: spacing.xs,
  },
  logoutButton: {
    padding: spacing.sm,
  },
  sectionHeader: {
    marginTop: spacing.md,
  },
  marketOverviewContainer: {
    backgroundColor: theme.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    marginHorizontal: spacing.md,
    ...shadows.medium,
  },
  marketOverviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  marketStats: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  marketStatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
  },
  marketStatText: {
    fontSize: 12,
    fontWeight: '600',
  },
  liveIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: theme.onBackground,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: theme.onSurface,
    opacity: 0.7,
    marginTop: 2,
  },
  listContent: {
    paddingBottom: spacing.xl,
  },
});