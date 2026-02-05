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
import { LinearGradient } from 'expo-linear-gradient';
import { Dimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useStock } from '../context/StockContext';
import { useTheme } from '../context/ThemeContext';
import { apiService } from '../services/api';
import { socketService } from '../services/socket';
import { formatCurrency, formatPriceChange, getChangeColor } from '../utils/helpers';
import { spacing, borderRadius, shadows } from '../theme/styles';
import TradeModal from '../components/TradeModal';

const screenWidth = Dimensions.get('window').width;

export default function StockDetailScreen({ route, navigation }) {
  const { symbol } = route.params;
  const { getStockBySymbol } = useStock();
  const { theme } = useTheme();
  const [stock, setStock] = useState(null);
  const [stockInfo, setStockInfo] = useState(null);
  const [historicalData, setHistoricalData] = useState([]);
  const [userHolding, setUserHolding] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [tradeType, setTradeType] = useState('buy');
  const [chartPeriod, setChartPeriod] = useState(7);

  const styles = createStyles(theme);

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
        <ActivityIndicator size="large" color={theme.primary} />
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
        color: (opacity = 1) => theme.primary + Math.floor(opacity * 255).toString(16).padStart(2, '0'),
        strokeWidth: 3,
      },
    ],
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient
          colors={[theme.surface, theme.surface + 'DD']}
          style={styles.header}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.onSurface} />
          </TouchableOpacity>
          <View style={styles.headerContent}>
            <Text style={styles.symbol}>{stock.symbol}</Text>
            <Text style={styles.companyName}>{stockInfo?.company_name || 'Company Name'}</Text>
          </View>
        </LinearGradient>

        {/* Price Info */}
        <LinearGradient
          colors={[theme.primary, theme.primaryVariant]}
          style={styles.priceSection}
        >
          <Text style={styles.price}>{formatCurrency(stock.price)}</Text>
          <View style={[styles.changeContainer, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
            <Ionicons
              name={isPositive ? 'trending-up' : 'trending-down'}
              size={20}
              color={theme.onPrimary}
            />
            <Text style={[styles.change, { color: theme.onPrimary }]}>
              {formatPriceChange(stock.change, stock.changePercent)}
            </Text>
          </View>
        </LinearGradient>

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
                  backgroundColor: theme.surface,
                  backgroundGradientFrom: theme.surface,
                  backgroundGradientTo: theme.surface + 'AA',
                  decimalPlaces: 2,
                  color: (opacity = 1) => theme.primary + Math.floor(opacity * 255).toString(16).padStart(2, '0'),
                  labelColor: (opacity = 1) => theme.onSurface + Math.floor(opacity * 255).toString(16).padStart(2, '0'),
                  style: {
                    borderRadius: borderRadius.lg,
                  },
                  propsForDots: {
                    r: '6',
                    strokeWidth: '3',
                    stroke: theme.primary,
                    fill: theme.primary,
                  },
                  propsForBackgroundLines: {
                    strokeDasharray: '',
                    stroke: theme.onSurface + '20',
                    strokeWidth: 1,
                  },
                  fillShadowGradient: theme.primary,
                  fillShadowGradientOpacity: 0.3,
                }}
                bezier
                withShadow={false}
                withDots={true}
                withInnerLines={true}
                withOuterLines={false}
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
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.xl,
    paddingTop: spacing.xxl * 2,
    ...shadows.medium,
  },
  backButton: {
    marginRight: spacing.lg,
    padding: spacing.sm,
    backgroundColor: theme.onPrimary + '20',
    borderRadius: borderRadius.md,
  },
  headerContent: {
    flex: 1,
  },
  symbol: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.onSurface,
  },
  companyName: {
    fontSize: 16,
    color: theme.onSurface,
    opacity: 0.7,
    marginTop: 2,
  },
  priceSection: {
    padding: spacing.xxl,
    alignItems: 'center',
    ...shadows.medium,
  },
  price: {
    fontSize: 42,
    fontWeight: 'bold',
    color: theme.onPrimary,
    marginBottom: spacing.lg,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.small,
  },
  change: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  periodSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: theme.surface,
    paddingVertical: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xl,
    ...shadows.small,
  },
  periodButton: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    marginHorizontal: spacing.sm,
    borderRadius: borderRadius.lg,
    backgroundColor: theme.background,
    borderWidth: 1,
    borderColor: theme.onSurface + '30',
    ...shadows.small,
  },
  periodButtonActive: {
    backgroundColor: theme.primary,
    borderColor: theme.primary,
  },
  periodText: {
    fontSize: 14,
    color: theme.onSurface,
    fontWeight: '600',
  },
  periodTextActive: {
    color: theme.onPrimary,
  },
  chartContainer: {
    backgroundColor: theme.surface,
    margin: spacing.lg,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    ...shadows.large,
  },
  chart: {
    borderRadius: borderRadius.lg,
    marginVertical: spacing.md,
  },
  holdingContainer: {
    backgroundColor: theme.surface,
    margin: spacing.lg,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: theme.primary + '30',
    ...shadows.large,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.onSurface,
    marginBottom: spacing.lg,
  },
  holdingInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  holdingItem: {
    width: '48%',
    marginBottom: spacing.lg,
    backgroundColor: theme.background,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    ...shadows.small,
  },
  holdingLabel: {
    fontSize: 14,
    color: theme.onSurface,
    opacity: 0.7,
    marginBottom: spacing.sm,
  },
  holdingValue: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.onSurface,
  },
  infoContainer: {
    backgroundColor: theme.surface,
    margin: spacing.lg,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    marginBottom: 120,
    ...shadows.large,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  infoItem: {
    width: '48%',
    marginBottom: spacing.lg,
    backgroundColor: theme.background,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    ...shadows.small,
  },
  infoLabel: {
    fontSize: 14,
    color: theme.onSurface,
    opacity: 0.7,
    marginBottom: spacing.sm,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.onSurface,
  },
  tradeButtons: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: theme.surface,
    padding: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: theme.onSurface + '20',
    ...shadows.large,
  },
  tradeButton: {
    flex: 1,
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    marginHorizontal: spacing.sm,
    ...shadows.medium,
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

  // Enhanced web chart styles
  webChart: {
    backgroundColor: theme.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    height: 220,
    position: 'relative',
    ...shadows.large,
  },
  webChartTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.onSurface,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  webChartLine: {
    position: 'relative',
    height: 140,
    backgroundColor: theme.background,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: theme.onSurface + '20',
  },
  webChartPoint: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  webChartDot: {
    position: 'absolute',
    width: 10,
    height: 10,
    backgroundColor: theme.primary,
    borderRadius: 5,
    transform: [{ translateX: -5 }, { translateY: 5 }],
    ...shadows.small,
  },
  webChartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  webChartLabel: {
    fontSize: 12,
    color: theme.onSurface,
    opacity: 0.7,
    fontWeight: '500',
  },
});