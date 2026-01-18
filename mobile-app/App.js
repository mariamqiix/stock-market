import React from 'react';
import { StatusBar } from 'expo-status-bar';
import Toast from 'react-native-toast-message';
import { AuthProvider } from './src/context/AuthContext';
import { StockProvider } from './src/context/StockContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <AuthProvider>
      <StockProvider>
        <StatusBar style="auto" />
        <AppNavigator />
        <Toast />
      </StockProvider>
    </AuthProvider>
  );
}
