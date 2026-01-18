import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatCurrency, formatPriceChange, getChangeColor } from '../utils/helpers';

export default function StockCard({ stock, onPress }) {
  const changeColor = getChangeColor(stock.change);
  const isPositive = stock.change >= 0;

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

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginVertical: 6,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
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
    color: '#333',
    marginBottom: 4,
  },
  price: {
    fontSize: 16,
    color: '#666',
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 4,
  },
  trendIcon: {
    marginRight: 4,
  },
  change: {
    fontSize: 14,
    fontWeight: '600',
  },
  volume: {
    fontSize: 12,
    color: '#999',
  },
});