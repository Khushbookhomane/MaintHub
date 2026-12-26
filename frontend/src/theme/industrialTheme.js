/**
 * MaintHub — Clean Industrial Design Palette
 * Grounded light-first workshop surfaces with natural slate dark mode.
 */

export const colors = {
  // Brand Primary (Cobalt)
  primary: '#2563EB',
  primaryLight: '#3B82F6',
  primaryDark: '#1D4ED8',
  primaryMuted: 'rgba(37, 99, 235, 0.10)',

  // Accent (Industrial Amber)
  secondary: '#D97706',
  secondaryLight: '#F59E0B',
  secondaryDark: '#B45309',
  secondaryMuted: 'rgba(217, 119, 6, 0.10)',

  // Neutral Dark Surfaces (Matte Charcoal)
  darkBg: '#111315',
  darkSurface1: '#191C20',
  darkSurface2: '#21252B',
  darkSurface3: '#2A2F36',
  darkBorder: '#2D323A',
  darkBorderLight: '#3D444F',

  // Light Surfaces (Crisp Paper & Warm Neutral)
  lightBg: '#F4F5F7',
  lightSurface1: '#FFFFFF',
  lightSurface2: '#F9FAFB',
  lightSurface3: '#F0F2F5',
  lightBorder: '#E2E5EA',

  // Semantic Status
  success: '#16A34A',
  successLight: '#22C55E',
  successBg: 'rgba(22, 163, 74, 0.10)',

  warning: '#D97706',
  warningLight: '#F59E0B',
  warningBg: 'rgba(217, 119, 6, 0.10)',

  danger: '#DC2626',
  dangerLight: '#EF4444',
  dangerBg: 'rgba(220, 38, 38, 0.10)',

  info: '#0284C7',
  infoBg: 'rgba(2, 132, 199, 0.10)',

  offline: '#6B7280',
  offlineBg: 'rgba(107, 114, 128, 0.12)',

  // Typography
  textPrimaryDark: '#F3F4F6',
  textSecondaryDark: '#A1A7B3',
  textMutedDark: '#78808C',

  textPrimaryLight: '#111827',
  textSecondaryLight: '#4B5563',
  textMutedLight: '#6B7280',

  // Telemetry Series
  tempColor: '#EA580C',
  humidityColor: '#0284C7',
  rpmColor: '#4F46E5',
  vibColor: '#DB2777',
  healthColor: '#16A34A'
};

export const getTheme = (isDarkMode = false) => ({
  isDark: isDarkMode,
  bg: isDarkMode ? colors.darkBg : colors.lightBg,
  card: isDarkMode ? colors.darkSurface1 : colors.lightSurface1,
  cardElevated: isDarkMode ? colors.darkSurface2 : colors.lightSurface2,
  cardHover: isDarkMode ? colors.darkSurface3 : colors.lightSurface3,
  border: isDarkMode ? colors.darkBorder : colors.lightBorder,
  borderLight: isDarkMode ? colors.darkBorderLight : '#CBD5E1',
  text: isDarkMode ? colors.textPrimaryDark : colors.textPrimaryLight,
  textSecondary: isDarkMode ? colors.textSecondaryDark : colors.textSecondaryLight,
  textMuted: isDarkMode ? colors.textMutedDark : colors.textMutedLight,
  ...colors
});
