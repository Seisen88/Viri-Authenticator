import 'react-native-get-random-values';
import 'react-native-gesture-handler';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppState, AppStateStatus, Platform, Alert, View } from 'react-native';

// Prevent screenshots on Android (only works in native builds, not Expo Go)
if (Platform.OS === 'android') {
  try {
    const { NativeModules } = require('react-native');
    NativeModules.RNFlag?.setSecureFlag?.(true);
  } catch {}
}
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AccountsProvider } from './src/contexts/AccountsContext';
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { PremiumProvider } from './src/contexts/PremiumContext';
import { LockScreen } from './src/screens/LockScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { AppSettings } from './src/types';
import { loadSettings, saveSettings } from './src/utils/storage';

function AppInner() {
  const { colors, isDark } = useTheme();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const backgroundedAt = useRef<number | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settingsRef = useRef<AppSettings | null>(null);
  const prevAppState = useRef(AppState.currentState);

  const resetIdleTimer = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    const s = settingsRef.current;
    if (!s) return;
    const lockAfter = s.autoLockSeconds ?? 0;
    const requiresLock = s.biometricEnabled || s.pinEnabled;
    if (!requiresLock || lockAfter === 0) return;
    idleTimer.current = setTimeout(async () => {
      const latest = await loadSettings();
      settingsRef.current = latest;
      setSettings(latest);
      setIsLocked(true);
    }, lockAfter * 1000);
  }, []);


  useEffect(() => {
    async function init() {
      try {
        const loaded = await loadSettings();
        settingsRef.current = loaded;
        setSettings(loaded);
        setIsLocked(loaded.biometricEnabled || loaded.pinEnabled);
        // Auto-backup reminder — warn if no backup in 7 days
        if (loaded.lastBackupAt) {
          const daysSince = (Date.now() - loaded.lastBackupAt) / (1000 * 60 * 60 * 24);
          if (daysSince >= 7) {
            setTimeout(() => {
              Alert.alert('Backup Reminder', `It's been ${Math.floor(daysSince)} days since your last backup. Consider backing up your accounts.`, [
                { text: 'Later' },
                { text: 'Back Up Now', onPress: () => {} },
              ]);
            }, 2000);
          }
        }
      } catch {
        setSettings({
          biometricEnabled: false,
          pinEnabled: false,
          autoLockSeconds: 0,
          hasOnboarded: false,
        });
      } finally {
        setIsLoading(false);
      }
    }
    init().then(() => resetIdleTimer());
  }, []);

  useEffect(() => {
    const handleAppStateChange = async (nextState: AppStateStatus) => {
      const prev = prevAppState.current;
      prevAppState.current = nextState;

      // Only record background time when leaving active — not when returning through inactive
      if (prev === 'active' && (nextState === 'background' || nextState === 'inactive')) {
        backgroundedAt.current = Date.now();
        if (idleTimer.current) clearTimeout(idleTimer.current);
      } else if (nextState === 'active') {
        // Always reload settings so changes from SettingsScreen are picked up
        const latest = await loadSettings();
        settingsRef.current = latest;
        setSettings(latest);
        const requiresLock = latest.biometricEnabled || latest.pinEnabled;
        const lockAfter = latest.autoLockSeconds ?? 0;
        if (requiresLock && backgroundedAt.current !== null) {
          const elapsed = (Date.now() - backgroundedAt.current) / 1000;
          // 0 means Off — never auto-lock on background return
          if (lockAfter > 0 && elapsed >= lockAfter) {
            backgroundedAt.current = null;
            setIsLocked(true);
            return;
          }
        }
        backgroundedAt.current = null;
        resetIdleTimer();
      }
    };
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription.remove();
  }, []);

  const handleUnlock = useCallback(() => {
    setIsLocked(false);
    resetIdleTimer();
  }, [resetIdleTimer]);

  useEffect(() => {
    if (isLocked && idleTimer.current) {
      clearTimeout(idleTimer.current);
      idleTimer.current = null;
    }
  }, [isLocked]);

  const handleOnboardingComplete = useCallback(async () => {
    if (!settings) return;
    const updated = { ...settings, hasOnboarded: true };
    setSettings(updated);
    await saveSettings(updated);
  }, [settings]);

  if (isLoading || !settings) return null;

  const requiresLock = settings.biometricEnabled || settings.pinEnabled;
  const bg = colors.background;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: bg }}>
      <View style={{ flex: 1 }} onTouchStart={resetIdleTimer}>
        <SafeAreaProvider>
          <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={bg} />
          {!settings.hasOnboarded ? (
            <OnboardingScreen onComplete={handleOnboardingComplete} />
          ) : requiresLock && isLocked ? (
            <LockScreen settings={settings} onUnlock={handleUnlock} />
          ) : (
            <PremiumProvider>
              <AccountsProvider>
                <AppNavigator />
              </AccountsProvider>
            </PremiumProvider>
          )}
        </SafeAreaProvider>
      </View>
    </GestureHandlerRootView>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  );
}
