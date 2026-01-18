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
import { formatCurrency, formatPriceChange, getChangeColor } from '../utils/helpers';
import StockCard from '../components/StockCard';
import PortfolioSummary from '../components/PortfolioSummary';

export default function DashboardScreen({ navigation }) {
  const { stocks, loading: stocksLoading, connected } = useStock();
  const { user, logout } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [portfolioRefreshKey, setPortfolioRefreshKey] = useState(0);

  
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
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
            <Ionicons name="log-out-outline" size={24} color="#666" />
          </TouchableOpacity>
        </View>
      </View>
      
      <PortfolioSummary key={portfolioRefreshKey} refreshKey={portfolioRefreshKey} />
      
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Market Overview</Text>
        <Text style={styles.sectionSubtitle}>
          {stocks.length} stocks • Updates every 200ms
        </Text>
      </View>
    </View>
  );

  if (stocksLoading && stocks.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Loading market data...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={stocks}
        renderItem={renderStockItem}
        keyExtractor={(item) => item.symbol}
        ListHeaderComponent={renderHeader}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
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
  header: {
    backgroundColor: '#fff',
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 10,
    marginBottom: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 16,
    color: '#666',
  },
  usernameText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 2,
  },
  connectionStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 10,
  },
  connectionText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  logoutButton: {
    padding: 8,
  },
  sectionHeader: {
    marginTop: 10,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  listContent: {
    paddingBottom: 20,
  },
});