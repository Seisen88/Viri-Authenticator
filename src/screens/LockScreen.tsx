import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppSettings } from '../types';
import { useBiometric } from '../hooks/useBiometric';
import { BiometricLock } from '../components/BiometricLock';
import { PINEntry } from '../components/PINEntry';
import { verifyPIN } from '../utils/pin';
import { Colors, Typography, Spacing } from '../theme';

const MAX_PIN_ATTEMPTS = 5;

interface LockScreenProps {
  settings: AppSettings;
  onUnlock: () => void;
}

type LockMode = 'biometric' | 'pin';

export const LockScreen: React.FC<LockScreenProps> = ({ settings, onUnlock }) => {
  const [mode, setMode] = useState<LockMode>(
    settings.biometricEnabled ? 'biometric' : 'pin',
  );
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinAttempts, setPinAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);

  const { isAvailable, isEnrolled, biometricType, isAuthenticating, authenticate, error: biometricError } = useBiometric();

  const tryBiometric = useCallback(async () => {
    if (!settings.biometricEnabled || !isAvailable || !isEnrolled) return;

    const success = await authenticate();
    if (success) onUnlock();
  }, [settings.biometricEnabled, isAvailable, isEnrolled, authenticate, onUnlock]);

  useEffect(() => {
    if (settings.biometricEnabled && isAvailable && isEnrolled) {
      tryBiometric();
    }
  }, []);

  const handlePINComplete = useCallback(
    async (pin: string) => {
      if (isLocked || !settings.pinHash || !settings.pinSalt) return;

      const valid = await verifyPIN(pin, settings.pinHash, settings.pinSalt);

      if (valid) {
        setPinError(null);
        onUnlock();
        return;
      }

      const newAttempts = pinAttempts + 1;
      setPinAttempts(newAttempts);

      if (newAttempts >= MAX_PIN_ATTEMPTS) {
        setIsLocked(true);
        setPinError(`Too many incorrect attempts. Please restart the app.`);
        return;
      }

      const remaining = MAX_PIN_ATTEMPTS - newAttempts;
      setPinError(
        `Incorrect PIN. ${remaining} attempt${remaining !== 1 ? 's' : ''} remaining.`,
      );
    },
    [isLocked, settings.pinHash, settings.pinSalt, pinAttempts, onUnlock],
  );

  const switchToPIN = useCallback(() => {
    setMode('pin');
    setPinError(null);
  }, []);

  const switchToBiometric = useCallback(() => {
    setMode('biometric');
    tryBiometric();
  }, [tryBiometric]);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.appName}>Viri</Text>
        <Text style={styles.subtitle}>Your accounts are protected</Text>
      </View>

      <View style={styles.body}>
        {mode === 'biometric' && settings.biometricEnabled ? (
          <BiometricLock
            biometricType={biometricType}
            isAuthenticating={isAuthenticating}
            error={biometricError}
            onAuthenticate={tryBiometric}
            onUsePIN={switchToPIN}
            pinEnabled={settings.pinEnabled ?? false}
          />
        ) : (
          <PINEntry
            onPINComplete={handlePINComplete}
            title="Enter PIN"
            subtitle="Enter your PIN to access your accounts."
            error={pinError}
            isLoading={isLocked}
            onCancel={
              settings.biometricEnabled && isAvailable && isEnrolled
                ? switchToBiometric
                : undefined
            }
          />
        )}
      </View>

      {mode === 'pin' && settings.biometricEnabled && isAvailable && isEnrolled && (
        <TouchableOpacity style={styles.switchBtn} onPress={switchToBiometric}>
          <Text style={styles.switchBtnText}>Use Biometrics</Text>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.black,
    alignItems: 'center',
  },
  header: {
    paddingTop: Spacing.huge,
    paddingBottom: Spacing.xxxl,
    alignItems: 'center',
  },
  appName: {
    fontSize: Typography.fontSize2xl,
    fontWeight: Typography.fontWeightBold,
    color: Colors.white,
    marginBottom: Spacing.xs,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: Typography.fontSizeMd,
    color: Colors.gray500,
  },
  body: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxxl,
  },
  switchBtn: {
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.xxl,
  },
  switchBtnText: {
    fontSize: Typography.fontSizeMd,
    color: Colors.gray500,
  },
});
