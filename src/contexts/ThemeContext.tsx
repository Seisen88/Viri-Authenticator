import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { darkColors, lightColors, ColorTheme } from '../theme';
import { loadSettings, saveSettings } from '../utils/storage';

type ThemePreference = 'dark' | 'light' | 'system';

interface ThemeContextValue {
  colors: ColorTheme;
  preference: ThemePreference;
  isDark: boolean;
  setPreference: (pref: ThemePreference) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: darkColors,
  preference: 'system',
  isDark: true,
  setPreference: async () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    loadSettings().then((s) => {
      if (s.theme) setPreferenceState(s.theme);
    }).catch(() => {});
  }, []);

  const isDark =
    preference === 'dark' ||
    (preference === 'system' && systemScheme !== 'light');

  const colors = isDark ? darkColors : lightColors;

  const setPreference = async (pref: ThemePreference) => {
    setPreferenceState(pref);
    try {
      const settings = await loadSettings();
      await saveSettings({ ...settings, theme: pref });
    } catch {}
  };

  return (
    <ThemeContext.Provider value={{ colors, preference, isDark, setPreference }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
