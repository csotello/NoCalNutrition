import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import EncryptedStorage from 'react-native-encrypted-storage';
import { setColorTheme, type AppTheme } from '../styles/colors';

interface ThemeContextValue {
  theme: AppTheme;
  toggleTheme: (useLightTheme: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'dark',
  toggleTheme: () => undefined,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<AppTheme>('dark');

  useEffect(() => {
    let mounted = true;
    EncryptedStorage.getItem('appTheme')
      .then(storedTheme => {
        if (storedTheme !== 'light' && storedTheme !== 'dark') return;
        if (mounted) {
          setColorTheme(storedTheme);
          setTheme(storedTheme);
        }
      })
      .catch(error => console.error('Failed to load app theme', error));

    return () => {
      mounted = false;
    };
  }, []);

  const toggleTheme = useCallback((useLightTheme: boolean) => {
    const nextTheme: AppTheme = useLightTheme ? 'light' : 'dark';
    setColorTheme(nextTheme);
    setTheme(nextTheme);
    EncryptedStorage.setItem('appTheme', nextTheme).catch(error =>
      console.error('Failed to save app theme', error),
    );
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
