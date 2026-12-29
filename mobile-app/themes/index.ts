import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

export const GlobSuiteLightColors = {
  primary: '#2563EB',
  onPrimary: '#FFFFFF',
  primaryContainer: '#EFF6FF',
  onPrimaryContainer: '#1E40AF',
  secondary: '#142B4A',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#1E3A5F',
  onSecondaryContainer: '#F1F5F9',
  tertiary: '#0D9488',
  onTertiary: '#FFFFFF',
  background: '#F8FAFC',
  onBackground: '#0F172A',
  surface: '#FFFFFF',
  onSurface: '#0F172A',
  outline: '#E2E8F0',
  error: '#DC2626',
};

export const GlobSuiteDarkColors = {
  primary: '#3B82F6',
  onPrimary: '#FFFFFF',
  primaryContainer: '#1E3A5F',
  onPrimaryContainer: '#93C5FD',
  secondary: '#142B4A',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#111C2E',
  onSecondaryContainer: '#F1F5F9',
  tertiary: '#14B8A6',
  onTertiary: '#FFFFFF',
  background: '#0B1220',
  onBackground: '#F1F5F9',
  surface: '#162235',
  onSurface: '#F1F5F9',
  outline: '#29384D',
  error: '#EF4444',
};

export const LightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    ...GlobSuiteLightColors,
  },
};

export const DarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    ...GlobSuiteDarkColors,
  },
};

