import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { formatCurrency, formatPriceChange, getChangeColor } from '../utils/helpers';
import { spacing, borderRadius, shadows } from '../theme/styles';

export default function StockCard({ stock, onPress }) {
  const { theme } = useTheme();
  const changeColor = getChangeColor(stock.change);
  const isPositive = stock.change >= 0;

  const styles = createStyles(theme);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.cardContent}>
        <View style={styles.leftSection}>
          <Text style={styles.symbol}>{stock.symbol}</Text>
          <Text style={styles.price}>{formatCurrency(stock.price)}</Text>
        </View>
        
        <View style={styles.rightSection}>
          <View style={[styles.changeContainer, { backgroundColor: changeColor + '20' }]}>
            <Ionicons
              name={isPositive ? 'trending-up' : 'trending-down'}
              size={16}
              color={changeColor}
              style={styles.trendIcon}
            />
            <Text style={[styles.change, { color: changeColor }]}>
              {formatPriceChange(stock.change, stock.changePercent)}
            </Text>
          </View>
          
          <Text style={styles.volume}>
            Vol: {formatVolume(stock.volume)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const formatVolume = (volume) => {
  if (volume >= 1000000) {
    return (volume / 1000000).toFixed(1) + 'M';
  } else if (volume >= 1000) {
    return (volume / 1000).toFixed(0) + 'K';
  }
  return volume?.toString() || '0';
};

const createStyles = (theme) => StyleSheet.create({
  card: {
    backgroundColor: theme.elevation,
    marginHorizontal: spacing.xl,
    marginVertical: spacing.xs,
    borderRadius: borderRadius.md,
    ...shadows.medium,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
  },
  leftSection: {
    flex: 1,
  },
  rightSection: {
    alignItems: 'flex-end',
  },
  symbol: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.onBackground,
    marginBottom: spacing.xs,
  },
  price: {
    fontSize: 16,
    color: theme.onSurface,
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    marginBottom: spacing.xs,
  },
  trendIcon: {
    marginRight: spacing.xs,
  },
  change: {
    fontSize: 14,
    fontWeight: '600',
  },
  volume: {
    fontSize: 12,
    color: theme.onSurface,
    opacity: 0.8,
  },
});
