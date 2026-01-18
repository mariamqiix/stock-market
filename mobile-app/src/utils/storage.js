import { Platform } from 'react-native';

let SecureStore;

// Dynamically import SecureStore only for non-web platforms
if (Platform.OS !== 'web') {
  SecureStore = require('expo-secure-store');
}

// Web-compatible storage fallback using localStorage
const webStorage = {
  async getItemAsync(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      console.warn('localStorage.getItem failed:', error);
      return null;
    }
  },

  async setItemAsync(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn('localStorage.setItem failed:', error);
    }
  },

  async deleteItemAsync(key) {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.warn('localStorage.removeItem failed:', error);
    }
  }
};

// Export storage methods that work on both web and native
export const storage = {
  async getItemAsync(key) {
    if (Platform.OS === 'web') {
      return webStorage.getItemAsync(key);
    } else {
      return SecureStore.getItemAsync(key);
    }
  },

  async setItemAsync(key, value) {
    if (Platform.OS === 'web') {
      return webStorage.setItemAsync(key, value);
    } else {
      return SecureStore.setItemAsync(key, value);
    }
  },

  async deleteItemAsync(key) {
    if (Platform.OS === 'web') {
      return webStorage.deleteItemAsync(key);
    } else {
      return SecureStore.deleteItemAsync(key);
    }
  }
};