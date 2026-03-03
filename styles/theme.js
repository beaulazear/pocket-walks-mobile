/**
 * Pocket Walks + Scoopers - v5 Design System
 * Unified theme for walk management and block scooping
 */

export const colors = {
  // Primary brand green (from Scoopers v5)
  green: '#2E7D32',
  greenLight: '#E8F5E9',
  greenGlow: 'rgba(46, 125, 50, 0.15)',
  greenBorder: 'rgba(46, 125, 50, 0.4)',

  // Neutrals
  dark: '#1B1B1B',
  gray: '#6B7280',
  grayLight: '#9CA3AF',
  grayBg: '#F3F4F6',
  white: '#FFFFFF',
  pageBg: '#FAFAFA',

  // Accents
  orange: '#E65100',
  orangeLight: '#FFF3E0',
  blue: '#4285F4',
  blueAccent: '#1565C0',

  // Map colors (for scoop features)
  mapBg: '#E8E4DA',
  mapRoad: '#FFFFFF',
  mapRoadStroke: '#D1CCC0',
  mapPark: '#C8E6C9',
  mapBuilding: '#D5D0C4',

  // Legacy aliases for backwards compatibility
  primary: '#2E7D32',
  primaryDark: '#1B5E20',
  primaryLight: '#4CAF50',
  secondary: '#E65100',
  background: '#FAFAFA',
  surface: '#FFFFFF',
  text: '#1B1B1B',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
  inactive: '#9CA3AF',
  success: '#2E7D32',
  warning: '#E65100',
  error: '#DB2777', // Magenta - accessible for color blindness
  info: '#4285F4',
  accent: '#2E7D32',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const typography = {
  sizes: {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 17,
    xl: 22,
    xxl: 26,
    logo: 24,
  },
  weights: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
  },
  families: {
    regular: 'DMSans_400Regular',
    medium: 'DMSans_500Medium',
    semibold: 'DMSans_600SemiBold',
    bold: 'DMSans_700Bold',
    extrabold: 'DMSans_800ExtraBold',
  },
  // Preset styles from Scoopers v5 design spec
  styles: {
    logo: {
      fontFamily: 'DMSans_800ExtraBold',
      fontSize: 24,
      letterSpacing: -0.5,
    },
    headline: {
      fontFamily: 'DMSans_800ExtraBold',
      fontSize: 22,
      letterSpacing: -0.3,
      lineHeight: 28,
    },
    sectionLabel: {
      fontFamily: 'DMSans_700Bold',
      fontSize: 11,
      letterSpacing: 1.5,
      textTransform: 'uppercase',
    },
    cardTitle: {
      fontFamily: 'DMSans_700Bold',
      fontSize: 17,
    },
    body: {
      fontFamily: 'DMSans_500Medium',
      fontSize: 14,
    },
    bodySmall: {
      fontFamily: 'DMSans_400Regular',
      fontSize: 12,
    },
    statLarge: {
      fontFamily: 'DMSans_800ExtraBold',
      fontSize: 26,
      lineHeight: 26,
    },
    price: {
      fontFamily: 'DMSans_800ExtraBold',
      fontSize: 22,
      lineHeight: 22,
    },
  },
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
};

export const layout = {
  screenPadding: 20,
  headerHeight: 60,
  tabBarHeight: 60,
  mapHeight: 280, // For scoop map feature
  maxWidth: 390, // Design is optimized for mobile
  cardPadding: {
    vertical: 18,
    horizontal: 20,
  },
};

// Unified theme export for convenience
export const theme = {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  layout,
  // Convenience aliases
  fonts: typography.families,
};
