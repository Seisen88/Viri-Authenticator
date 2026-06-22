import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Account } from '../types';
import { parseOTPUri } from '../utils/otpUri';
import { parseGoogleAuthMigrationUrl } from '../utils/googleAuthMigration';
import { validateOTPSecret } from '../utils/totp';
import { darkColors as Colors, Typography, Spacing, BorderRadius } from '../theme';
import { useTheme } from '../contexts/ThemeContext';

type Tab = 'scan' | 'manual';

interface AddAccountProps {
  onAdd: (params: Omit<Account, 'id' | 'createdAt'>) => Promise<void>;
  onCancel: () => void;
  onAddMultiple?: (accounts: Omit<Account, 'id' | 'createdAt'>[]) => Promise<number>;
}

export const AddAccount: React.FC<AddAccountProps> = ({ onAdd, onCancel, onAddMultiple }) => {
  const [activeTab, setActiveTab] = useState<Tab>('scan');
  const [scanned, setScanned] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const handleBarcodeScan = useCallback(
    async ({ data }: { data: string }) => {
      if (scanned || isSubmitting) return;
      setScanned(true);

      // Google Authenticator migration QR code
      if (data.startsWith('otpauth-migration://')) {
        setIsSubmitting(true);
        try {
          const accounts = parseGoogleAuthMigrationUrl(data);

          if (onAddMultiple) {
            const added = await onAddMultiple(
              accounts.map(({ id: _id, createdAt: _c, ...rest }) => rest),
            );
            Alert.alert(
              'Import Complete',
              `${added} account${added !== 1 ? 's' : ''} imported from Google Authenticator.`,
              [{ text: 'Done', onPress: onCancel }],
            );
          } else {
            // Fallback: add one by one
            for (const account of accounts) {
              const { id: _id, createdAt: _c, ...rest } = account;
              await onAdd(rest);
            }
            Alert.alert(
              'Import Complete',
              `${accounts.length} account${accounts.length !== 1 ? 's' : ''} imported.`,
              [{ text: 'Done', onPress: onCancel }],
            );
          }
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to import.';
          Alert.alert('Import Failed', message, [
            { text: 'Try Again', onPress: () => setScanned(false) },
          ]);
          setScanned(false);
        } finally {
          setIsSubmitting(false);
        }
        return;
      }

      // Standard single-account OTP URI
      try {
        const parsed = parseOTPUri(data);
        setIsSubmitting(true);
        await onAdd({
          issuer: parsed.issuer,
          label: parsed.label,
          secret: parsed.secret,
          algorithm: parsed.algorithm,
          digits: parsed.digits,
          period: parsed.period,
          type: parsed.type,
          counter: parsed.counter ?? 0,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Invalid QR code.';
        Alert.alert('Invalid QR Code', message, [
          { text: 'Try Again', onPress: () => setScanned(false) },
        ]);
        setScanned(false);
      } finally {
        setIsSubmitting(false);
      }
    },
    [scanned, isSubmitting, onAdd, onAddMultiple, onCancel],
  );

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        {(['scan', 'manual'] as Tab[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.tab, activeTab === tab && styles.tabActive]}
            onPress={() => setActiveTab(tab)}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === tab }}
          >
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'scan' ? 'Scan QR Code' : 'Enter Manually'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'scan' ? (
        <QRScannerTab
          permission={permission}
          requestPermission={requestPermission}
          scanned={scanned}
          isSubmitting={isSubmitting}
          onBarcodeScan={handleBarcodeScan}
          onResetScan={() => setScanned(false)}
        />
      ) : (
        <ManualEntryTab onAdd={onAdd} isSubmitting={isSubmitting} setIsSubmitting={setIsSubmitting} />
      )}
    </View>
  );
};

// ─── QR Scanner Tab ──────────────────────────────────────────────────────────

interface QRScannerTabProps {
  permission: ReturnType<typeof useCameraPermissions>[0];
  requestPermission: ReturnType<typeof useCameraPermissions>[1];
  scanned: boolean;
  isSubmitting: boolean;
  onBarcodeScan: (data: { data: string }) => void;
  onResetScan: () => void;
}

const QRScannerTab: React.FC<QRScannerTabProps> = ({
  permission,
  requestPermission,
  scanned,
  isSubmitting,
  onBarcodeScan,
  onResetScan,
}) => {
  if (!permission) {
    return <View style={styles.cameraPlaceholder} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionIcon}>📷</Text>
        <Text style={styles.permissionTitle}>Camera Access Required</Text>
        <Text style={styles.permissionSubtitle}>
          Allow camera access to scan QR codes from your accounts.
        </Text>
        <TouchableOpacity style={styles.permissionBtn} onPress={requestPermission}>
          <Text style={styles.permissionBtnText}>Allow Camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.cameraContainer}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        facing="back"
        onBarcodeScanned={scanned ? undefined : onBarcodeScan}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
      />

      <View style={styles.scanOverlay}>
        <View style={styles.scanFrame}>
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />
        </View>
        <Text style={styles.scanHint}>Position QR code within the frame</Text>
      </View>

      {(scanned || isSubmitting) && (
        <View style={styles.scannedOverlay}>
          {isSubmitting ? (
            <ActivityIndicator size="large" color={Colors.white} />
          ) : (
            <TouchableOpacity style={styles.rescanBtn} onPress={onResetScan}>
              <Text style={styles.rescanBtnText}>Scan Again</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

// ─── Manual Entry Tab ─────────────────────────────────────────────────────────

interface ManualEntryTabProps {
  onAdd: (params: Omit<Account, 'id' | 'createdAt'>) => Promise<void>;
  isSubmitting: boolean;
  setIsSubmitting: (v: boolean) => void;
}

const ManualEntryTab: React.FC<ManualEntryTabProps> = ({ onAdd, isSubmitting, setIsSubmitting }) => {
  const { colors } = useTheme();
  const [issuer, setIssuer] = useState('');
  const [label, setLabel] = useState('');
  const [secret, setSecret] = useState('');
  const [otpType, setOtpType] = useState<'totp' | 'hotp'>('totp');
  const [counter, setCounter] = useState('0');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};
    if (!issuer.trim()) newErrors.issuer = 'Service name is required.';
    if (!label.trim()) newErrors.label = 'Account label is required.';
    const secretValidation = validateOTPSecret(secret);
    if (!secretValidation.valid) newErrors.secret = secretValidation.error || 'Invalid secret.';
    if (otpType === 'hotp') {
      const n = parseInt(counter, 10);
      if (isNaN(n) || n < 0) newErrors.counter = 'Counter must be a positive number.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [issuer, label, secret, otpType, counter]);

  const handleSubmit = useCallback(async () => {
    if (!validate() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onAdd({
        issuer: issuer.trim(),
        label: label.trim(),
        secret: secret.trim(),
        algorithm: 'SHA1',
        digits: 6,
        period: 30,
        type: otpType,
        counter: otpType === 'hotp' ? parseInt(counter, 10) : 0,
      });
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to add account.');
    } finally {
      setIsSubmitting(false);
    }
  }, [validate, isSubmitting, onAdd, issuer, label, secret, otpType, counter, setIsSubmitting]);

  return (
    <KeyboardAvoidingView style={[styles.manualContainer, { backgroundColor: colors.background }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.formScroll} contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">

        {/* OTP Type toggle */}
        <View style={styles.field}>
          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Type</Text>
          <View style={[styles.typeToggle, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            {(['totp', 'hotp'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.typeBtn, otpType === t && { backgroundColor: colors.gray700 }]}
                onPress={() => setOtpType(t)}
              >
                <Text style={[styles.typeBtnText, { color: otpType === t ? colors.text : colors.textMuted }]}>
                  {t === 'totp' ? 'Time-based (TOTP)' : 'Counter-based (HOTP)'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <FormField label="Service Name" placeholder="e.g. GitHub" value={issuer} onChangeText={setIssuer} error={errors.issuer} autoCapitalize="words" colors={colors} />
        <FormField label="Account" placeholder="e.g. user@example.com" value={label} onChangeText={setLabel} error={errors.label} autoCapitalize="none" keyboardType="email-address" colors={colors} />
        <FormField label="2FA Key" placeholder="e.g. JBSWY3DPEHPK3PXP" value={secret} onChangeText={setSecret} error={errors.secret} autoCapitalize="characters" autoCorrect={false} hint="Find this in your account's two-factor authentication settings." multiline colors={colors} />

        {otpType === 'hotp' && (
          <FormField label="Initial Counter" placeholder="0" value={counter} onChangeText={setCounter} error={errors.counter} keyboardType="numeric" colors={colors} />
        )}

        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: colors.white }, isSubmitting && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting
            ? <ActivityIndicator size="small" color={colors.black} />
            : <Text style={[styles.submitBtnText, { color: colors.black }]}>Add Account</Text>
          }
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

// ─── Form Field ───────────────────────────────────────────────────────────────

interface FormFieldProps {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  hint?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric';
  multiline?: boolean;
  colors: ReturnType<typeof useTheme>['colors'];
}

const FormField: React.FC<FormFieldProps> = ({
  label, placeholder, value, onChangeText, error, hint,
  autoCapitalize = 'sentences', autoCorrect = true,
  keyboardType = 'default', multiline = false, colors,
}) => (
  <View style={styles.field}>
    <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
    <TextInput
      style={[
        styles.input,
        { backgroundColor: colors.surfaceElevated, borderColor: error ? colors.expiring : colors.border, color: colors.text },
        multiline && styles.inputMultiline,
      ]}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      value={value}
      onChangeText={onChangeText}
      autoCapitalize={autoCapitalize}
      autoCorrect={autoCorrect}
      keyboardType={keyboardType}
      multiline={multiline}
      numberOfLines={multiline ? 3 : 1}
      returnKeyType={multiline ? 'default' : 'next'}
    />
    {error ? <Text style={[styles.fieldError, { color: colors.expiring }]}>{error}</Text> : null}
    {hint && !error ? <Text style={[styles.fieldHint, { color: colors.textMuted }]}>{hint}</Text> : null}
  </View>
);

// ─── Styles ───────────────────────────────────────────────────────────────────

const CORNER_SIZE = 22;
const CORNER_THICKNESS = 3;

const styles = StyleSheet.create({
  container: { flex: 1 },
  typeToggle: {
    flexDirection: 'column',
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  typeBtn: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
  },
  typeBtnText: { fontSize: Typography.fontSizeSm, fontWeight: '500' },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A2A',
    backgroundColor: '#000000',
  },
  tab: {
    flex: 1,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: Colors.white,
  },
  tabText: {
    fontSize: Typography.fontSizeMd,
    color: Colors.gray500,
    fontWeight: Typography.fontWeightMedium,
  },
  tabTextActive: {
    color: Colors.white,
  },

  // Camera
  cameraContainer: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  cameraPlaceholder: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanFrame: {
    width: 220,
    height: 220,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: Colors.white,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderTopLeftRadius: 4,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderTopRightRadius: 4,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderBottomLeftRadius: 4,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderBottomRightRadius: 4,
  },
  scanHint: {
    marginTop: Spacing.xl,
    fontSize: Typography.fontSizeSm,
    color: Colors.white,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    overflow: 'hidden',
  },
  scannedOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rescanBtn: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.white,
  },
  rescanBtnText: {
    color: Colors.black,
    fontWeight: Typography.fontWeightSemibold,
    fontSize: Typography.fontSizeMd,
  },

  // Permission
  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xxxl,
    backgroundColor: Colors.black,
  },
  permissionIcon: {
    fontSize: 56,
    marginBottom: Spacing.xl,
  },
  permissionTitle: {
    fontSize: Typography.fontSizeLg,
    fontWeight: Typography.fontWeightSemibold,
    color: Colors.white,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  permissionSubtitle: {
    fontSize: Typography.fontSizeMd,
    color: Colors.gray400,
    textAlign: 'center',
    marginBottom: Spacing.xxxl,
    lineHeight: 22,
  },
  permissionBtn: {
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.xxxl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  permissionBtnText: {
    color: Colors.black,
    fontWeight: Typography.fontWeightSemibold,
    fontSize: Typography.fontSizeMd,
  },

  // Manual entry
  manualContainer: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  formScroll: {
    flex: 1,
  },
  formContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.huge,
  },
  field: {
    marginBottom: Spacing.xl,
  },
  fieldLabel: {
    fontSize: Typography.fontSizeSm,
    fontWeight: Typography.fontWeightMedium,
    color: Colors.gray400,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    fontSize: Typography.fontSizeMd,
    color: Colors.white,
  },
  inputError: {
    borderColor: Colors.expiring,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  fieldError: {
    fontSize: Typography.fontSizeXs,
    color: Colors.expiring,
    marginTop: Spacing.xs,
  },
  fieldHint: {
    fontSize: Typography.fontSizeXs,
    color: Colors.gray600,
    marginTop: Spacing.xs,
    lineHeight: 16,
  },
  submitBtn: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  submitBtnDisabled: {
    opacity: 0.5,
  },
  submitBtnText: {
    color: Colors.black,
    fontSize: Typography.fontSizeMd,
    fontWeight: Typography.fontWeightBold,
  },
});
