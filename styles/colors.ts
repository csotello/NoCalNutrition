export type AppTheme = 'dark' | 'light';

export const themes = {
  dark: {
    legacyBackground: '#3d3c3a',
    background: '#171a1d',
    surface: '#24282c',
    surfaceRaised: '#30363b',
    border: '#42494f',
    text: '#f5f7f8',
    textMuted: '#c0c7cc',
    accent: '#6fdc6f',
    accentSoft: '#8bd3a8',
    protein: '#f08a84',
    fat: '#e8c66a',
    carbs: '#83b6ef',
    danger: '#f08a84',
    success: '#447c58',
    successDark: '#178237',
    white: '#ffffff',
    black: '#000000',
    gray: '#808080',
  },
  light: {
    legacyBackground: '#f4f6f7',
    background: '#f4f6f7',
    surface: '#ffffff',
    surfaceRaised: '#e9eef0',
    border: '#cbd4d9',
    text: '#172027',
    textMuted: '#52616b',
    accent: '#26723b',
    accentSoft: '#397e4a',
    protein: '#b9423c',
    fat: '#8a6911',
    carbs: '#286ba8',
    danger: '#b9423c',
    success: '#447c58',
    successDark: '#26723b',
    white: '#172027',
    black: '#ffffff',
    gray: '#808080',
  },
} as const;

export type ThemeColors = (typeof themes)[AppTheme];

export let colors: ThemeColors = themes.dark;
export let themeRevision = 0;

export function setColorTheme(theme: AppTheme): void {
  colors = themes[theme];
  themeRevision += 1;
}
