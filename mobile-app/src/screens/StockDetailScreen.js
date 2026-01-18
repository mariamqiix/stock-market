import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useStock } from '../context/StockContext';
import { apiService } from '../services/api';
import { socketService } from '../services/socket';
import { formatCurrency, formatPriceChange, getChangeColor } from '../utils/helpers';
import TradeModal from '../components/TradeModal';

const screenWidth = Dimensions.get('window').width;

export default function StockDetailScreen({ route, navigation }) {
  const { symbol } = route.params;
  const { getStockBySymbol } = useStock();
  const [stock, setStock] = useState(null);
  const [stockInfo, setStockInfo] = useState(null);
  const [historicalData, setHistoricalData] = useState([]);
  const [userHolding, setUserHolding] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [tradeType, setTradeType] = useState('buy');
  const [chartPeriod, setChartPeriod] = useState(7);

  useEffect(() => {

    const currentStock = getStockBySymbol(symbol);
    setStock(currentStock);


    fetchStockData();
    fetchUserHolding();


    const handlePortfolioUpdate = (data) => {
      console.log('StockDetail: Received portfolio update');

      if (data.holdings) {
        const holding = data.holdings.find(h => h.stock_symbol === symbol);
        setUserHolding(holding || null);
      }
    };

    const handleTransactionUpdate = (transaction) => {
      console.log('StockDetail: Received transaction update:', transaction);

      if (transaction.stock_symbol === symbol) {
        setTimeout(() => fetchUserHolding(), 500);
      }
    };


    socketService.onPortfolioUpdate(handlePortfolioUpdate);
    socketService.onTransactionUpdate(handleTransactionUpdate);


    const interval = setInterval(() => {
      const updatedStock = getStockBySymbol(symbol);
      setStock(updatedStock);
    }, 5000);

    return () => {
      clearInterval(interval);

      socketService.off('portfolioUpdate', handlePortfolioUpdate);
      socketService.off('transactionUpdate', handleTransactionUpdate);
    };
  }, [symbol, getStockBySymbol]);


  useFocusEffect(
    React.useCallback(() => {
      console.log('🔄 StockDetailScreen focused - refetching data for', symbol);
      setLoading(true);


      fetchStockData();
      fetchUserHolding();


      const currentStock = getStockBySymbol(symbol);
      setStock(currentStock);

      return () => {
        console.log('🔄 StockDetailScreen unfocused for', symbol);
      };
    }, [symbol, getStockBySymbol])
  );

  const fetchStockData = async () => {
    try {
      console.log('🔄 Fetching stock data for:', symbol);
      setLoading(true);


      setStockInfo(null);
      setHistoricalData([]);


      const [infoResponse, historyResponse] = await Promise.all([
        apiService.getStockInfo(symbol),
        apiService.getStockHistory(symbol, chartPeriod)
      ]);

      if (infoResponse.success) {
        console.log('✅ Stock info fetched successfully for:', symbol);
        setStockInfo(infoResponse.data);
      } else {
        console.error('❌ Stock info error:', infoResponse.message);
      }

      if (historyResponse.success) {
        console.log('✅ Stock history fetched successfully for:', symbol);
        setHistoricalData(historyResponse.data);
      } else {
        console.error('❌ Stock history error:', historyResponse.message);
      }
    } catch (error) {
      console.error('❌ Error fetching stock data:', error);
      Alert.alert('Error', 'Failed to load stock information');
    } finally {
      setLoading(false);
    }
  };

  const fetchUserHolding = async () => {
    try {
      console.log('🔄 Fetching user holding for:', symbol);
      const response = await apiService.getHolding(symbol);
      if (response.success) {
        console.log('✅ User holding fetched successfully for:', symbol, response.data);
        setUserHolding(response.data);
      } else {
        console.log('ℹ️ No holding found for:', symbol);
        setUserHolding(null);
      }
    } catch (error) {
      console.error('❌ Error fetching user holding:', error);
      setUserHolding(null);
    }
  };

  const handleTrade = (type) => {
    setTradeType(type);
    setShowTradeModal(true);
  };

  const handleTradeSuccess = () => {
    fetchUserHolding();
  };

  const handleChartPeriodChange = (days) => {
    setChartPeriod(days);

    fetchStockData();
  };

  if (!stock) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#667eea" />
        <Text style={styles.loadingText}>Loading stock data...</Text>
      </View>
    );
  }

  const changeColor = getChangeColor(stock.change);
  const isPositive = stock.change >= 0;


  const chartData = {
    labels: historicalData.slice(-6).map(item => {
      const date = new Date(item.timestamp);
      return date.getMonth() + 1 + '/' + date.getDate();
    }),
    datasets: [
      {
        data: historicalData.slice(-6).map(item => item.price),
        color: (opacity = 1) => `rgba(102, 126, 234, ${opacity})`,
        strokeWidth: 2,
      },
    ],
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.symbol}>{stock.symbol}</Text>
            <Text style={styles.companyName}>{stockInfo?.company_name || 'Company Name'}</Text>
          </View>
        </View>

        {/* Price Info */}
        <View style={styles.priceSection}>
          <Text style={styles.price}>{formatCurrency(stock.price)}</Text>
          <View style={[styles.changeContainer, { backgroundColor: changeColor + '20' }]}>
            <Ionicons
              name={isPositive ? 'trending-up' : 'trending-down'}
              size={20}
              color={changeColor}
            />
            <Text style={[styles.change, { color: changeColor }]}>
              {formatPriceChange(stock.change, stock.changePercent)}
            </Text>
          </View>
        </View>

        {/* Chart Period Selector */}
        <View style={styles.periodSelector}>
          {[7, 30, 90].map(days => (
            <TouchableOpacity
              key={days}
              style={[
                styles.periodButton,
                chartPeriod === days && styles.periodButtonActive
              ]}
              onPress={() => handleChartPeriodChange(days)}
            >
              <Text style={[
                styles.periodText,
                chartPeriod === days && styles.periodTextActive
              ]}>
                {days === 7 ? '1W' : days === 30 ? '1M' : '3M'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Chart */}
        {historicalData.length > 0 && (
          <View style={styles.chartContainer}>
            {Platform.OS === 'web' ? (
              <View style={[styles.chart, styles.webChart]}>
                <Text style={styles.webChartTitle}>Price Chart - {chartPeriod} Days</Text>
                <View style={styles.webChartLine}>
                  {chartData.datasets[0].data.map((point, index) => (
                    <View key={index} style={styles.webChartPoint}>
                      <View style={[styles.webChartDot, {
                        left: `${(index / (chartData.datasets[0].data.length - 1)) * 90}%`,
                        bottom: `${((point - Math.min(...chartData.datasets[0].data)) / (Math.max(...chartData.datasets[0].data) - Math.min(...chartData.datasets[0].data))) * 80 + 10}%`
                      }]} />
                    </View>
                  ))}
                </View>
                <View style={styles.webChartLabels}>
                  <Text style={styles.webChartLabel}>${Math.min(...chartData.datasets[0].data).toFixed(2)}</Text>
                  <Text style={styles.webChartLabel}>${Math.max(...chartData.datasets[0].data).toFixed(2)}</Text>
                </View>
              </View>
            ) : (
              <LineChart
                data={chartData}
                width={screenWidth - 40}
                height={220}
                chartConfig={{
                  backgroundColor: '#ffffff',
                  backgroundGradientFrom: '#ffffff',
                  backgroundGradientTo: '#ffffff',
                  decimalPlaces: 2,
                  color: (opacity = 1) => `rgba(102, 126, 234, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                  style: {
                    borderRadius: 16,
                  },
                  propsForDots: {
                    r: '4',
                    strokeWidth: '2',
                    stroke: '#667eea',
                  },
                }}
                bezier
                style={styles.chart}
              />
            )}
          </View>
        )}

        {/* User Holdings */}
        {userHolding && (
          <View style={styles.holdingContainer}>
            <Text style={styles.sectionTitle}>Your Position</Text>
            <View style={styles.holdingInfo}>
              <View style={styles.holdingItem}>
                <Text style={styles.holdingLabel}>Shares</Text>
                <Text style={styles.holdingValue}>{userHolding.quantity}</Text>
              </View>
              <View style={styles.holdingItem}>
                <Text style={styles.holdingLabel}>Avg Price</Text>
                <Text style={styles.holdingValue}>{formatCurrency(userHolding.average_price)}</Text>
              </View>
              <View style={styles.holdingItem}>
                <Text style={styles.holdingLabel}>Current Value</Text>
                <Text style={styles.holdingValue}>{formatCurrency(userHolding.current_value)}</Text>
              </View>
              <View style={styles.holdingItem}>
                <Text style={styles.holdingLabel}>P&L</Text>
                <Text style={[
                  styles.holdingValue,
                  { color: getChangeColor(userHolding.profit_loss) }
                ]}>
                  {formatCurrency(userHolding.profit_loss)}
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Stock Info */}
        <View style={styles.infoContainer}>
          <Text style={styles.sectionTitle}>Market Data</Text>
          <View style={styles.infoGrid}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Volume</Text>
              <Text style={styles.infoValue}>{stock.volume?.toLocaleString() || 'N/A'}</Text>
            </View>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Sector</Text>
              <Text style={styles.infoValue}>{stockInfo?.sector || 'N/A'}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Trade Buttons */}
      <View style={styles.tradeButtons}>
        <TouchableOpacity
          style={[styles.tradeButton, styles.buyButton]}
          onPress={() => handleTrade('buy')}
        >
          <Text style={styles.tradeButtonText}>Buy</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tradeButton, styles.sellButton]}
          onPress={() => handleTrade('sell')}
        >
          <Text style={styles.tradeButtonText}>Sell</Text>
        </TouchableOpacity>
      </View>

      {/* Trade Modal */}
      <TradeModal
        visible={showTradeModal}
        onClose={() => setShowTradeModal(false)}
        stock={stock}
        tradeType={tradeType}
        userHolding={userHolding}
        onTradeSuccess={handleTradeSuccess}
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
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  backButton: {
    marginRight: 15,
  },
  headerContent: {
    flex: 1,
  },
  symbol: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  companyName: {
    fontSize: 16,
    color: '#666',
    marginTop: 2,
  },
  priceSection: {
    backgroundColor: '#fff',
    padding: 20,
    alignItems: 'center',
  },
  price: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  change: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 5,
  },
  periodSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 15,
    marginBottom: 10,
  },
  periodButton: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginHorizontal: 5,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  periodButtonActive: {
    backgroundColor: '#667eea',
  },
  periodText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  periodTextActive: {
    color: '#fff',
  },
  chartContainer: {
    backgroundColor: '#fff',
    margin: 10,
    borderRadius: 16,
    padding: 10,
    alignItems: 'center',
  },
  chart: {
    borderRadius: 16,
  },
  holdingContainer: {
    backgroundColor: '#fff',
    margin: 10,
    borderRadius: 16,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  holdingInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  holdingItem: {
    width: '48%',
    marginBottom: 15,
  },
  holdingLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  holdingValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  infoContainer: {
    backgroundColor: '#fff',
    margin: 10,
    borderRadius: 16,
    padding: 20,
    marginBottom: 100,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  infoItem: {
    width: '48%',
    marginBottom: 15,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  tradeButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: '#fff',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  tradeButton: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  buyButton: {
    backgroundColor: '#4CAF50',
  },
  sellButton: {
    backgroundColor: '#F44336',
  },
  tradeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },

  webChart: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    height: 220,
    position: 'relative',
  },
  webChartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  webChartLine: {
    position: 'relative',
    height: 140,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 10,
  },
  webChartPoint: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  webChartDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    backgroundColor: '#667eea',
    borderRadius: 4,
    transform: [{ translateX: -4 }, { translateY: 4 }],
  },
  webChartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  webChartLabel: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
});