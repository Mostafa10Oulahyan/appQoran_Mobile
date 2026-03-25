/**
 * Quran App Color Palette & Theme
 * Calm Sage · Slate Grey · Carbon Black · Mist Grey · Pure White
 */

import { Platform } from 'react-native';

// Project Color Palette
export const Palette = {
  calmSage: '#829B8C',
  slateGrey: '#47585C',
  carbonBlack: '#1B2225',
  mistGrey: '#C0C9CC',
  pureWhite: '#FFFFFF',
  // Extended palette
  sageLight: '#A8BFB0',
  sageDark: '#5E7A66',
  greyDark: '#2C3A3E',
  overlay: 'rgba(27, 34, 37, 0.6)',
  cardBg: 'rgba(255, 255, 255, 0.08)',
  cardBgLight: 'rgba(130, 155, 140, 0.12)',
  success: '#6BBF8A',
  danger: '#E05C5C',
};

export const Colors = {
  light: {
    text: Palette.carbonBlack,
    textSecondary: Palette.slateGrey,
    background: Palette.pureWhite,
    tint: Palette.calmSage,
    icon: Palette.slateGrey,
    tabIconDefault: Palette.mistGrey,
    tabIconSelected: Palette.calmSage,
    card: Palette.pureWhite,
    border: Palette.mistGrey,
  },
  dark: {
    text: Palette.pureWhite,
    textSecondary: Palette.mistGrey,
    background: Palette.carbonBlack,
    tint: Palette.calmSage,
    icon: Palette.mistGrey,
    tabIconDefault: Palette.slateGrey,
    tabIconSelected: Palette.calmSage,
    card: Palette.greyDark,
    border: Palette.slateGrey,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
