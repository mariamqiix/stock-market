import React, { createContext, useContext, useEffect, useState } from 'react';
import { storage } from '../utils/storage';
import { apiService } from '../services/api';
import { socketService } from '../services/socket';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const storedToken = await storage.getItemAsync('token');
      if (storedToken) {
        setToken(storedToken);
        apiService.setAuthToken(storedToken);
        
        
        const response = await apiService.getProfile();
        if (response.success) {
          setUser(response.user);
          
          socketService.authenticateUser(storedToken);
        } else {
          await logout();
        }
      }
    } catch (error) {
      console.error('Auth check error:', error);
      await logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await apiService.login(email, password);
      
      if (response.success) {
        const { token: authToken, user: userData } = response;
        
        await storage.setItemAsync('token', authToken);
        setToken(authToken);
        setUser(userData);
        apiService.setAuthToken(authToken);
        
        
        socketService.authenticateUser(authToken);
        
        return { success: true };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const register = async (username, email, password) => {
    try {
      const response = await apiService.register(username, email, password);
      
      if (response.success) {
        const { token: authToken, user: userData } = response;
        
        await storage.setItemAsync('token', authToken);
        setToken(authToken);
        setUser(userData);
        apiService.setAuthToken(authToken);
        
        
        socketService.authenticateUser(authToken);
        
        return { success: true };
      } else {
        return { success: false, message: response.message };
      }
    } catch (error) {
      console.error('Register error:', error);
      return { 
        success: false, 
        message: error.response?.data?.message || 'Registration failed' 
      };
    }
  };

  const logout = async () => {
    try {
      await storage.deleteItemAsync('token');
      setToken(null);
      setUser(null);
      apiService.setAuthToken(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const updateUser = (userData) => {
    setUser(prevUser => ({ ...prevUser, ...userData }));
  };

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    updateUser,
    isAuthenticated: !!user
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};