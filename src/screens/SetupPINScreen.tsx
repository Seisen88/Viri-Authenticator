import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { PINEntry } from '../components/PINEntry';
import { RootStackParamList, AppSettings } from '../types';
import { loadSettings, saveSettings } from '../utils/storage';
import { hashPIN, verifyPIN, validatePINFormat, isPINTrivial } from '../utils/pin';
import { hapticSuccess, hapticError } from '../utils/haptics';
import { Colors, Typography, Spacing } from '../theme';

type SetupPINNavProp = StackNavigationProp<RootStackParamList, 'SetupPIN'>;
type SetupPINRouteProp = RouteProp<RootStackParamList, 'SetupPIN'>;

type Step = 'current' | 'new' | 'confirm';

export const SetupPINScreen: React.FC = () => {
  const navigation = useNavigation<SetupPINNavProp>();
  const route = useRoute<SetupPINRouteProp>();
  const { mode } = route.params;

  const [step, setStep] = useState<Step>(mode === 'change' ? 'current' : 'new');
  const [pendingPIN, setPendingPIN] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleCurrentPIN = useCallback(async (pin: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const settings = await loadSettings();
      if (!settings.pinHash || !settings.pinSalt) {
        setError('No PIN set. Please restart the app.');
        await hapticError();
        return;
      }
      const valid = await verifyPIN(pin, settings.pinHash, settings.pinSalt);
      if (!valid) {
        setError('Incorrect PIN. Try again.');
        await hapticError();
        return;
      }
      await hapticSuccess();
      setStep('new');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleNewPIN = useCallback(async (pin: string) => {
    const format = validatePINFormat(pin);
    if (!format.valid) {
      setError(format.error ?? 'Invalid PIN.');
      await hapticError();
      return;
    }
    if (isPINTrivial(pin)) {
      setError('PIN is too simple. Avoid sequences like 123456 or 000000.');
      await hapticError();
      return;
    }
    setError(null);
    setPendingPIN(pin);
    setStep('confirm');
  }, []);

  const handleConfirmPIN = useCallback(async (pin: string) => {
    if (pin !== pendingPIN) {
      setError('PINs do not match. Try again.');
      await hapticError();
      setStep('new');
      setPendingPIN('');
      return;
    }

    setIsLoading(true);
    try {
      const { hash, salt } = await hashPIN(pin);
      const settings = await loadSettings();
      const updated: AppSettings = {
        ...settings,
        pinEnabled: true,
        pinHash: hash,
        pinSalt: salt,
      };
      await saveSettings(updated);
      await hapticSuccess();
      setDone(true);
      setTimeout(() => navigation.goBack(), 1200);
    } finally {
      setIsLoading(false);
    }
  }, [pendingPIN, navigation]);

  const stepConfig: Record<Step, { title: string; subtitle: string; onComplete: (pin: string) => void }> = {
    current: {
      title: 'Current PIN',
      subtitle: 'Enter your existing PIN to continue.',
      onComplete: handleCurrentPIN,
    },
    new: {
      title: mode === 'create' ? 'Create PIN' : 'New PIN',
      subtitle: 'Choose a 6-digit PIN to protect your accounts.',
      onComplete: handleNewPIN,
    },
    confirm: {
      title: 'Confirm PIN',
      subtitle: 'Enter your PIN again to confirm.',
      onComplete: handleConfirmPIN,
    },
  };

  const config = stepConfig[step];

  if (done) {
    return (
      <SafeAreaView style={styles.screen} edges={['bottom']}>
        <View style={styles.successContainer}>
          <View style={styles.successCircle}>
            <Svg width={48} height={48} viewBox="0 0 24 24" fill="none">
              <Path d="M20 6 9 17l-5-5" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </View>
          <Text style={styles.successTitle}>PIN Set</Text>
          <Text style={styles.successSub}>Your account is now protected.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <View style={styles.stepIndicator}>
        {mode === 'change' && (
          <>
            <StepDot active={step === 'current'} done={step !== 'current'} />
            <View style={styles.stepLine} />
          </>
        )}
        <StepDot active={step === 'new'} done={step === 'confirm'} />
        <View style={styles.stepLine} />
        <StepDot active={step === 'confirm'} done={false} />
      </View>

      <View style={styles.body}>
        <PINEntry
          title={config.title}
          subtitle={config.subtitle}
          onPINComplete={config.onComplete}
          error={error}
          isLoading={isLoading}
          onCancel={() => navigation.goBack()}
        />
      </View>
    </SafeAreaView>
  );
};

const StepDot: React.FC<{ active: boolean; done: boolean }> = ({ active, done }) => (
  <View style={[
    styles.dot,
    active && styles.dotActive,
    done && styles.dotDone,
  ]} />
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.black, alignItems: 'center' },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  dot: {
    width: 8, height: 8,
    borderRadius: 4,
    backgroundColor: Colors.gray700,
  },
  dotActive: { backgroundColor: Colors.white, width: 10, height: 10, borderRadius: 5 },
  dotDone: { backgroundColor: Colors.gray400 },
  stepLine: { width: 24, height: 1, backgroundColor: Colors.border, marginHorizontal: 4 },
  body: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxxl,
  },
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  successCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#1A3A1A',
    borderWidth: 1,
    borderColor: '#66BB6A40',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.white,
  },
  successSub: {
    fontSize: 14,
    color: Colors.gray400,
  },
});
