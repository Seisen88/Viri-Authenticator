import React, { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, StyleSheet, TouchableOpacity, Switch,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { Dialog } from '../components/Dialog';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList, AppSettings } from '../types';
import { loadSettings, saveSettings, clearAllData } from '../utils/storage';
import { useBiometric } from '../hooks/useBiometric';
import { useTheme } from '../contexts/ThemeContext';
import { usePremium } from '../contexts/PremiumContext';
import { Typography, Spacing, BorderRadius } from '../theme';

type SettingsNavProp = StackNavigationProp<RootStackParamList, 'Settings'>;

const AUTO_LOCK_OPTIONS = [
  { label: 'Off', value: 0 },
  { label: '30 seconds', value: 30 },
  { label: '1 minute', value: 60 },
  { label: '5 minutes', value: 300 },
  { label: '15 minutes', value: 900 },
];

const THEME_OPTIONS: { label: string; value: 'dark' | 'light' | 'system' }[] = [
  { label: 'Dark', value: 'dark' },
  { label: 'Light', value: 'light' },
  { label: 'System', value: 'system' },
];

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<SettingsNavProp>();
  const { isAvailable, isEnrolled, biometricType } = useBiometric();
  const { colors, preference: themePref, setPreference: setThemePref } = useTheme();
  const { isPremium } = usePremium();

  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [showDisablePIN, setShowDisablePIN] = useState(false);
  const [showClearData, setShowClearData] = useState(false);

  useFocusEffect(useCallback(() => { loadSettings().then(setSettings); }, []));

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    if (!settings) return;
    const updated = { ...settings, ...patch };
    setSettings(updated);
    setSaving(true);
    await saveSettings(updated);
    setSaving(false);
  }, [settings]);

  const handleBiometricToggle = useCallback(async (value: boolean) => {
    if (value && (!isAvailable || !isEnrolled)) {
      Alert.alert('Biometrics Unavailable', 'No biometric authentication is enrolled on this device.');
      return;
    }
    await updateSettings({ biometricEnabled: value });
  }, [isAvailable, isEnrolled, updateSettings]);

  const handlePINToggle = useCallback(async (value: boolean) => {
    if (!settings) return;
    if (value) {
      navigation.navigate('SetupPIN', { mode: 'create' });
    } else {
      setShowDisablePIN(true);
    }
  }, [settings, navigation]);

  const handleClearData = useCallback(() => {
    setShowClearData(true);
  }, []);

  if (!settings) {
    return (
      <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['bottom']}>
        <View style={styles.centered}><ActivityIndicator color={colors.text} /></View>
      </SafeAreaView>
    );
  }

  const biometricLabel = biometricType === 'faceId' ? 'Face ID' : biometricType === 'fingerprint' ? 'Touch ID' : 'Biometrics';

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['bottom']}>
      <Dialog
        visible={showDisablePIN}
        title="Disable PIN"
        message="Are you sure you want to remove your PIN?"
        onDismiss={() => setShowDisablePIN(false)}
        buttons={[
          { text: 'Cancel', style: 'cancel' },
          { text: 'Disable', style: 'destructive', onPress: () => updateSettings({ pinEnabled: false, pinHash: undefined, pinSalt: undefined }) },
        ]}
      />
      <Dialog
        visible={showClearData}
        title="Clear All Data"
        message="This will permanently delete all your accounts and settings. This cannot be undone."
        onDismiss={() => setShowClearData(false)}
        buttons={[
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete Everything', style: 'destructive', onPress: async () => { await clearAllData(); } },
        ]}
      />
      <ScrollView contentContainerStyle={styles.content}>

        {/* Appearance */}
        <SectionHeader title="Appearance" colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          {THEME_OPTIONS.map((opt, i) => (
            <React.Fragment key={opt.value}>
              {i > 0 && <Divider colors={colors} />}
              <TouchableOpacity style={styles.row} onPress={() => setThemePref(opt.value)}>
                <Text style={[styles.rowLabel, { color: colors.text }]}>{opt.label}</Text>
                {themePref === opt.value && <Text style={[styles.checkmark, { color: colors.text }]}>✓</Text>}
              </TouchableOpacity>
            </React.Fragment>
          ))}
        </View>

        {/* Security */}
        <SectionHeader title="Security" colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <SettingsRow
            label={biometricLabel}
            sublabel={isAvailable && isEnrolled ? 'Unlock with biometrics' : 'Not available on this device'}
            colors={colors}
            right={
              <Switch
                value={settings.biometricEnabled}
                onValueChange={handleBiometricToggle}
                disabled={!isAvailable || !isEnrolled}
                trackColor={{ false: colors.gray700, true: colors.gray400 }}
                thumbColor={colors.background}
              />
            }
          />
          <Divider colors={colors} />
          <SettingsRow
            label="PIN Lock"
            sublabel={settings.pinEnabled ? 'PIN is enabled' : 'Protect with a 6-digit PIN'}
            colors={colors}
            right={
              <Switch
                value={settings.pinEnabled}
                onValueChange={handlePINToggle}
                trackColor={{ false: colors.gray700, true: colors.gray400 }}
                thumbColor={colors.background}
              />
            }
          />
          {settings.pinEnabled && (
            <>
              <Divider colors={colors} />
              <SettingsRow label="Change PIN" sublabel="Update your existing PIN" colors={colors}
                onPress={() => navigation.navigate('SetupPIN', { mode: 'change' })} chevron />
            </>
          )}
        </View>

        {/* Auto-lock */}
        {(settings.biometricEnabled || settings.pinEnabled) && (
          <>
            <SectionHeader title="Auto-Lock" colors={colors} />
            <View style={[styles.section, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              {AUTO_LOCK_OPTIONS.map((option, i) => (
                <React.Fragment key={option.value}>
                  {i > 0 && <Divider colors={colors} />}
                  <TouchableOpacity style={styles.row} onPress={() => updateSettings({ autoLockSeconds: option.value })}>
                    <Text style={[styles.rowLabel, { color: colors.text }]}>{option.label}</Text>
                    {settings.autoLockSeconds === option.value && <Text style={[styles.checkmark, { color: colors.text }]}>✓</Text>}
                  </TouchableOpacity>
                </React.Fragment>
              ))}
            </View>
          </>
        )}

        {/* Premium */}
        <SectionHeader title="Premium" colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <SettingsRow
            label={isPremium ? 'Viri Premium' : 'Upgrade to Premium'}
            sublabel={isPremium ? 'Unlimited accounts · Drive backup · Custom icons' : 'Unlock all features'}
            colors={colors}
            onPress={() => navigation.navigate('Premium')}
            chevron
            accent={!isPremium}
          />
          <Divider colors={colors} />
          <SettingsRow label="App Icon" sublabel="Customize your home screen icon" colors={colors}
            onPress={() => navigation.navigate('AppIcon')} chevron />
        </View>

        {/* Backup */}
        <SectionHeader title="Backup & Restore" colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <SettingsRow label="Backup & Restore" sublabel="Google Drive or export to file" colors={colors}
            onPress={() => navigation.navigate('Backup')} chevron />
        </View>

        {/* About */}
        <SectionHeader title="About" colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <SettingsRow label="Version" sublabel="1.0.0" colors={colors} />
          <Divider colors={colors} />
          <SettingsRow label="Storage" sublabel="All data stored locally on device" colors={colors} />
          <Divider colors={colors} />
          <SettingsRow label="Encryption" sublabel="AES-256 via OS Keychain / Keystore" colors={colors} />
        </View>

        {/* Danger Zone */}
        <SectionHeader title="Danger Zone" colors={colors} />
        <View style={[styles.section, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <TouchableOpacity style={styles.row} onPress={handleClearData}>
            <Text style={[styles.rowLabel, { color: colors.expiring }]}>Clear All Data</Text>
          </TouchableOpacity>
        </View>

        {saving && <Text style={[styles.savingText, { color: colors.textMuted }]}>Saving…</Text>}
      </ScrollView>
    </SafeAreaView>
  );
};

type C = ReturnType<typeof useTheme>['colors'];

const SectionHeader: React.FC<{ title: string; colors: C }> = ({ title, colors }) => (
  <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>{title.toUpperCase()}</Text>
);

const Divider: React.FC<{ colors: C }> = ({ colors }) => (
  <View style={[styles.divider, { backgroundColor: colors.border }]} />
);

interface SettingsRowProps {
  label: string;
  sublabel?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  accent?: boolean;
  colors: C;
}

const SettingsRow: React.FC<SettingsRowProps> = ({ label, sublabel, right, onPress, chevron, accent, colors }) => (
  <TouchableOpacity style={styles.row} onPress={onPress} disabled={!onPress} activeOpacity={onPress ? 0.6 : 1}>
    <View style={styles.rowLeft}>
      <Text style={[styles.rowLabel, { color: accent ? '#FFD54F' : colors.text }]}>{label}</Text>
      {sublabel ? <Text style={[styles.rowSublabel, { color: colors.textMuted }]}>{sublabel}</Text> : null}
    </View>
    {right ?? (chevron ? <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text> : null)}
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingBottom: Spacing.huge },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  sectionHeader: {
    fontSize: Typography.fontSizeXs, fontWeight: '600', letterSpacing: 0.8,
    marginTop: Spacing.xl, marginBottom: Spacing.xs, marginHorizontal: Spacing.lg,
  },
  section: { borderRadius: BorderRadius.lg, marginHorizontal: Spacing.lg, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md, minHeight: 52 },
  rowLeft: { flex: 1, marginRight: Spacing.md },
  rowLabel: { fontSize: Typography.fontSizeMd },
  rowSublabel: { fontSize: Typography.fontSizeXs, marginTop: 2 },
  chevron: { fontSize: 20 },
  checkmark: { fontSize: Typography.fontSizeMd, fontWeight: '700' },
  divider: { height: 1, marginLeft: Spacing.lg },
  savingText: { textAlign: 'center', fontSize: Typography.fontSizeXs, marginTop: Spacing.md },
});
