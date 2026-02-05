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
import { useTheme } from '../context/ThemeContext';
import { apiService } from '../services/api';
import { formatCurrency } from '../utils/helpers';
import { spacing, borderRadius, shadows } from '../theme/styles';

const createStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: theme.onSurface + '20',
    backgroundColor: theme.surface,
    ...shadows.small,
  },
  closeButton: {
    padding: spacing.sm,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.onSurface,
  },
  placeholder: {
    width: 34,
  },
  content: {
    flex: 1,
    padding: spacing.xl,
  },
  stockInfo: {
    alignItems: 'center',
    marginBottom: spacing.xxl,
    backgroundColor: theme.surface,
    padding: spacing.xl,
    borderRadius: borderRadius.lg,
    ...shadows.medium,
  },
  stockSymbol: {
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.onSurface,
  },
  stockPrice: {
    fontSize: 20,
    color: theme.primary,
    marginTop: spacing.sm,
    fontWeight: '600',
  },
  holdingInfo: {
    backgroundColor: theme.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: theme.primary + '30',
    ...shadows.small,
  },
  holdingText: {
    fontSize: 14,
    color: theme.onSurface,
    opacity: 0.8,
    marginBottom: spacing.sm,
  },
  inputSection: {
    marginBottom: spacing.xxl,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.onSurface,
    marginBottom: spacing.md,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.onSurface + '30',
    backgroundColor: theme.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    fontSize: 16,
    color: theme.onSurface,
    ...shadows.small,
  },
  maxButton: {
    marginTop: spacing.md,
    alignSelf: 'flex-end',
    backgroundColor: theme.primary + '20',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  maxButtonText: {
    fontSize: 14,
    color: theme.primary,
    fontWeight: '600',
  },
  summary: {
    backgroundColor: theme.surface,
    padding: spacing.xl,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.xxl,
    borderWidth: 1,
    borderColor: theme.primary + '30',
    ...shadows.medium,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 16,
    color: theme.onSurface,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.primary,
  },
  tradeButton: {
    paddingVertical: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    ...shadows.medium,
  },
  buyButton: {
    backgroundColor: '#4CAF50',
  },
  sellButton: {
    backgroundColor: '#F44336',
  },
  disabledButton: {
    backgroundColor: theme.onSurface + '40',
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
    marginTop: spacing.md,
    fontStyle: 'italic',
  },
});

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
  const { theme } = useTheme();

  const styles = createStyles(theme);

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
            <Ionicons name="close" size={24} color={theme.onSurface} />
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