import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiService } from '../services/api';
import { formatCurrency } from '../utils/helpers';

export default function TradeModal({
  visible,
  onClose,
  stock,
  tradeType,
  userHolding,
  onTradeSuccess,
}) {
  const [quantity, setQuantity] = useState('');
  const [loading, setLoading] = useState(false);

  // Early return if stock data is not available
  if (!stock || !stock.symbol || !stock.price) {
    return null;
  }

  const handleTrade = async () => {
    const qty = parseInt(quantity);
    
    if (!qty || qty <= 0) {
      Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }

    if (tradeType === 'sell' && (!userHolding || qty > userHolding.quantity)) {
      Alert.alert('Error', 'Insufficient shares to sell');
      return;
    }

    const totalAmount = qty * (stock?.price || 0);
    const action = tradeType === 'buy' ? 'purchase' : 'sell';

    Alert.alert(
      `Confirm ${tradeType.toUpperCase()}`,
      `Are you sure you want to ${action} ${qty} shares of ${stock?.symbol || 'stock'} for ${formatCurrency(totalAmount)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm', onPress: () => executeTrade(qty) },
      ]
    );
  };

  const executeTrade = async (qty) => {
    setLoading(true);
    
    try {
      let response;
      if (tradeType === 'buy') {
        response = await apiService.buyStock(stock?.symbol, qty, stock?.price || 0);
      } else {
        response = await apiService.sellStock(stock?.symbol, qty, stock?.price || 0);
      }

      if (response.success) {
        Alert.alert(
          'Success',
          `Successfully ${tradeType === 'buy' ? 'purchased' : 'sold'} ${qty} shares of ${stock?.symbol || 'stock'}`,
          [
            {
              text: 'OK',
              onPress: () => {
                setQuantity('');
                onTradeSuccess();
                onClose();
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', response.message || 'Transaction failed');
      }
    } catch (error) {
      console.error('Trade error:', error);
      Alert.alert('Error', error.response?.data?.message || 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = quantity ? parseInt(quantity) * (stock?.price || 0) : 0;
  const canSell = tradeType === 'sell' && userHolding && userHolding.quantity > 0;
  const maxSellQuantity = userHolding?.quantity || 0;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.title}>
            {tradeType === 'buy' ? 'Buy' : 'Sell'} {stock?.symbol || 'Stock'}
          </Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.content}>
          <View style={styles.stockInfo}>
            <Text style={styles.stockSymbol}>{stock?.symbol || ''}</Text>
            <Text style={styles.stockPrice}>{stock?.price ? formatCurrency(stock.price) : ''}</Text>
          </View>

          {tradeType === 'sell' && userHolding && (
            <View style={styles.holdingInfo}>
              <Text style={styles.holdingText}>
                You own: {userHolding.quantity} shares
              </Text>
              <Text style={styles.holdingText}>
                Avg Price: {formatCurrency(userHolding.average_price)}
              </Text>
            </View>
          )}

          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>Quantity</Text>
            <TextInput
              style={styles.input}
              value={quantity}
              onChangeText={setQuantity}
              placeholder="Enter number of shares"
              keyboardType="numeric"
              maxLength={10}
            />
            {tradeType === 'sell' && (
              <TouchableOpacity
                style={styles.maxButton}
                onPress={() => setQuantity(maxSellQuantity.toString())}
              >
                <Text style={styles.maxButtonText}>Max: {maxSellQuantity}</Text>
              </TouchableOpacity>
            )}
          </View>

          {quantity && (
            <View style={styles.summary}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total Amount:</Text>
                <Text style={styles.summaryValue}>
                  {formatCurrency(totalAmount)}
                </Text>
              </View>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.tradeButton,
              tradeType === 'buy' ? styles.buyButton : styles.sellButton,
              (!quantity || loading) && styles.disabledButton,
            ]}
            onPress={handleTrade}
            disabled={!quantity || loading || (tradeType === 'sell' && !canSell)}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.tradeButtonText}>
                {tradeType === 'buy' ? 'Buy Shares' : 'Sell Shares'}
              </Text>
            )}
          </TouchableOpacity>

          {tradeType === 'sell' && !canSell && (
            <Text style={styles.warningText}>
              You don't own any shares of this stock
            </Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  closeButton: {
    padding: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  placeholder: {
    width: 34, 
  },
  content: {
    flex: 1,
    padding: 20,
  },
  stockInfo: {
    alignItems: 'center',
    marginBottom: 30,
  },
  stockSymbol: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  stockPrice: {
    fontSize: 20,
    color: '#666',
    marginTop: 5,
  },
  holdingInfo: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
  },
  holdingText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  inputSection: {
    marginBottom: 30,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    color: '#333',
  },
  maxButton: {
    marginTop: 10,
    alignSelf: 'flex-end',
  },
  maxButtonText: {
    fontSize: 14,
    color: '#667eea',
    fontWeight: '600',
  },
  summary: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    borderRadius: 12,
    marginBottom: 30,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 16,
    color: '#333',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  tradeButton: {
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  buyButton: {
    backgroundColor: '#4CAF50',
  },
  sellButton: {
    backgroundColor: '#F44336',
  },
  disabledButton: {
    backgroundColor: '#ccc',
  },
  tradeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  warningText: {
    textAlign: 'center',
    color: '#F44336',
    fontSize: 14,
    marginTop: 10,
  },
});