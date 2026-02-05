// Modern Dark Theme Colors
export const lightTheme = {
  // Background colors
  background: '#FFFFFF',
  surface: '#F8F9FA',
  surfaceVariant: '#E3F2FD',
  
  // Primary colors
  primary: '#D32F2F', // Material red
  primaryVariant: '#B71C1C', // Dark red
  secondary: '#FF5722', // Red orange
  
  // Text colors
  onBackground: '#212121',
  onSurface: '#424242',
  onPrimary: '#FFFFFF',
  
  // Status colors
  success: '#4CAF50',
  error: '#F44336',
  warning: '#FF9800',
  info: '#2196F3',
  
  // Border and divider
  border: '#E0E0E0',
  divider: '#EEEEEE',
  
  // Card and elevation
  elevation: '#FFFFFF',
  shadow: '#000000',
  
  // Input colors
  inputBackground: '#FFFFFF',
  inputBorder: '#E0E0E0',
  placeholder: '#9E9E9E',
};

export const darkTheme = {
  // Background colors - Deep, rich blacks and grays
  background: '#0A0A0B', // Deep black
  surface: '#1A1B1E', // Dark gray surface
  surfaceVariant: '#2A2D32', // Elevated surface
  
  // Primary colors - Dark red gradient theme
  primary: '#CC2936', // Deep red
  primaryVariant: '#8B1A1A', // Darker red
  secondary: '#FF6B6B', // Bright red accent
  
  // Text colors
  onBackground: '#FFFFFF',
  onSurface: '#E8E8E8',
  onPrimary: '#FFFFFF',
  
  // Status colors - Adjusted for dark theme
  success: '#00C853', // Brighter green
  error: '#FF5252', // Softer red
  warning: '#FFB74D', // Warm orange
  info: '#40C4FF', // Bright blue
  
  // Border and divider
  border: '#383A3E',
  divider: '#2C2F33',
  
  // Card and elevation
  elevation: '#1F2125',
  shadow: '#000000',
  
  // Input colors
  inputBackground: '#252831',
  inputBorder: '#383A3E',
  placeholder: '#8B8E98',
  
  // Additional modern colors
  accent: '#FF1744', // Bright red accent
  highlight: '#FFCDD2', // Light red highlight
  muted: '#6B7280', // Muted gray
  
  // Gradient colors for modern effects
  gradientStart: '#CC2936', // Deep red
  gradientEnd: '#8B1A1A', // Darker red
  
  // Chart colors for financial data
  chartPositive: '#00E676',
  chartNegative: '#FF5252',
  chartNeutral: '#78909C',
};

export const getTheme = (isDark = true) => isDark ? darkTheme : lightTheme;