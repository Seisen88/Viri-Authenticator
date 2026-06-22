import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Dialog } from '../components/Dialog';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { GoogleSignin, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import * as SecureStore from 'expo-secure-store';
import { RootStackParamList } from '../types';
import { loadAccounts, saveAccount, loadSettings, saveSettings } from '../utils/storage';
import {
  getGoogleUser,
  deriveBackupKey,
  encryptBackup,
  decryptBackup,
  uploadBackupToDrive,
  downloadBackupFromDrive,
  getBackupMetadata,
  findBackupFile,
  GoogleUser,
} from '../utils/googleDrive';
import {
  serializeAccounts,
  deserializeAccounts,
  buildBackupEnvelope,
  parseBackupEnvelope,
  exportBackupToFile,
  importBackupFromFile,
} from '../utils/backup';
import { Account } from '../types';
import { Colors, Typography, Spacing, BorderRadius } from '../theme';
import { usePremium } from '../contexts/PremiumContext';
import { v4 as uuidv4 } from 'uuid';

const GOOGLE_TOKEN_KEY = 'google_access_token';
const GOOGLE_USER_KEY = 'google_user';
const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '';
const ANDROID_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? '';

GoogleSignin.configure({
  webClientId: WEB_CLIENT_ID,
  androidClientId: ANDROID_CLIENT_ID,
  scopes: ['https://www.googleapis.com/auth/drive.appdata'],
  offlineAccess: false,
});

type Status = 'idle' | 'loading' | 'success' | 'error';
type BackupNavProp = StackNavigationProp<RootStackParamList, 'Backup'>;

export const BackupScreen: React.FC = () => {
  const navigation = useNavigation<BackupNavProp>();
  const { isPremium } = usePremium();
  const [googleUser, setGoogleUser] = useState<GoogleUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [lastBackupTime, setLastBackupTime] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [confirmDialog, setConfirmDialog] = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);

  // Load saved session on mount, refreshing the token if needed
  useEffect(() => {
    async function loadSession() {
      try {
        const userRaw = await SecureStore.getItemAsync(GOOGLE_USER_KEY);
        if (!userRaw) return;
        // Always get a fresh token — GoogleSignin refreshes silently if expired
        const isSignedIn = await GoogleSignin.getCurrentUser();
        if (!isSignedIn) return;
        const tokens = await GoogleSignin.getTokens();
        const token = tokens.accessToken;
        await SecureStore.setItemAsync(GOOGLE_TOKEN_KEY, token);
        setAccessToken(token);
        setGoogleUser(JSON.parse(userRaw) as GoogleUser);
        fetchLastBackupTime(token);
      } catch {
        // Session gone, clear it so sign-in button shows
        await SecureStore.deleteItemAsync(GOOGLE_TOKEN_KEY);
        await SecureStore.deleteItemAsync(GOOGLE_USER_KEY);
      }
    }
    loadSession();
  }, []);

  const fetchLastBackupTime = async (token: string) => {
    try {
      const meta = await getBackupMetadata(token);
      if (meta) {
        setLastBackupTime(new Date(meta.modifiedTime).toLocaleString());
      }
    } catch {
      // Ignore
    }
  };

  const handleSignIn = useCallback(async () => {
    if (!WEB_CLIENT_ID) {
      showError('Google Drive backup requires a Web Client ID.');
      return;
    }
    setStatus('loading');
    try {
      await GoogleSignin.hasPlayServices();
      await GoogleSignin.signIn();
      const tokens = await GoogleSignin.getTokens();
      const token = tokens.accessToken;
      const user = await getGoogleUser(token);
      await SecureStore.setItemAsync(GOOGLE_TOKEN_KEY, token);
      await SecureStore.setItemAsync(GOOGLE_USER_KEY, JSON.stringify(user));
      setAccessToken(token);
      setGoogleUser(user);
      await fetchLastBackupTime(token);
      setStatus('idle');
    } catch (err) {
      if (isErrorWithCode(err)) {
        if (err.code === statusCodes.SIGN_IN_CANCELLED) {
          setStatus('idle');
        } else {
          showError(`Google sign-in failed (${err.code}): ${err.message}`);
        }
      } else {
        showError(`Google sign-in failed: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }, []);

  const handleSignOut = useCallback(() => {
    setConfirmDialog({
      title: 'Disconnect Google Account',
      message: 'This will only disconnect from this app — your Google account stays safe.',
      onConfirm: async () => {
        await GoogleSignin.signOut();
        await SecureStore.deleteItemAsync(GOOGLE_TOKEN_KEY);
        await SecureStore.deleteItemAsync(GOOGLE_USER_KEY);
        setGoogleUser(null);
        setAccessToken(null);
        setLastBackupTime(null);
      },
    });
  }, []);

  const handleBackupToDrive = useCallback(async () => {
    if (!accessToken || !googleUser) return;
    setStatus('loading');
    setStatusMessage('Preparing backup…');

    try {
      const accounts = await loadAccounts();
      if (accounts.length === 0) {
        showError('No accounts to back up.');
        return;
      }

      setStatusMessage('Encrypting…');
      const key = await deriveBackupKey(googleUser.id);
      const serialized = serializeAccounts(accounts);
      const encrypted = encryptBackup(serialized, key);
      const envelope = buildBackupEnvelope(encrypted, accounts.length);

      setStatusMessage('Uploading to Google Drive…');
      const existingId = await findBackupFile(accessToken);
      await uploadBackupToDrive(accessToken, envelope, existingId);

      await fetchLastBackupTime(accessToken);
      const s = await loadSettings();
      await saveSettings({ ...s, lastBackupAt: Date.now() });
      showSuccess(`${accounts.length} account${accounts.length !== 1 ? 's' : ''} backed up successfully.`);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Backup failed.');
    }
  }, [accessToken, googleUser]);

  const doRestoreFromDrive = useCallback(async () => {
    if (!accessToken || !googleUser) return;
    setStatus('loading');
    setStatusMessage('Downloading from Google Drive…');
    try {
      const raw = await downloadBackupFromDrive(accessToken);
      if (!raw) { showError('No backup found in your Google Drive.'); return; }
      setStatusMessage('Decrypting…');
      const envelope = parseBackupEnvelope(raw);
      const key = await deriveBackupKey(googleUser.id);
      const decrypted = decryptBackup(envelope.data, key);
      const backupAccounts = deserializeAccounts(decrypted);
      setStatusMessage('Importing accounts…');
      const existing = await loadAccounts();
      const existingSecrets = new Set(existing.map((a) => a.secret));
      let added = 0;
      for (const ba of backupAccounts) {
        if (!existingSecrets.has(ba.secret)) {
          await saveAccount({ id: uuidv4(), ...ba, createdAt: Date.now() });
          added++;
        }
      }
      showSuccess(added > 0 ? `${added} account${added !== 1 ? 's' : ''} restored.` : 'All accounts already exist — nothing added.');
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Restore failed.');
    }
  }, [accessToken, googleUser]);

  const handleRestoreFromDrive = useCallback(() => {
    if (!accessToken || !googleUser) return;
    setConfirmDialog({
      title: 'Restore from Google Drive',
      message: 'This will add all backed-up accounts to your app. Existing accounts will not be removed.',
      onConfirm: doRestoreFromDrive,
    });
  }, [accessToken, googleUser, doRestoreFromDrive]);

  const handleExportToFile = useCallback(async () => {
    if (!googleUser && !accessToken) {
      setConfirmDialog({
        title: 'Export Without Encryption',
        message: "Since you're not signed in to Google, the backup will not be encrypted. Store it somewhere safe.",
        onConfirm: () => doFileExport(null),
      });
    } else {
      doFileExport(googleUser);
    }
  }, [googleUser, accessToken]);

  const doFileExport = async (user: GoogleUser | null) => {
    setStatus('loading');
    setStatusMessage('Preparing export…');
    try {
      const accounts = await loadAccounts();
      if (accounts.length === 0) { showError('No accounts to export.'); return; }

      const serialized = serializeAccounts(accounts);
      let encrypted = serialized;
      if (user) {
        const key = await deriveBackupKey(user.id);
        encrypted = encryptBackup(serialized, key);
      }
      const envelope = buildBackupEnvelope(encrypted, accounts.length);
      await exportBackupToFile(envelope);
      setStatus('idle');
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const doImportFromFile = useCallback(async () => {
    setStatus('loading');
    setStatusMessage('Opening file picker…');
    try {
      const raw = await importBackupFromFile();
      const envelope = parseBackupEnvelope(raw);
      const decrypted = googleUser ? decryptBackup(envelope.data, await deriveBackupKey(googleUser.id)) : envelope.data;
      const backupAccounts = deserializeAccounts(decrypted);
      const existing = await loadAccounts();
      const existingSecrets = new Set(existing.map((a) => a.secret));
      let added = 0;
      for (const ba of backupAccounts) {
        if (!existingSecrets.has(ba.secret)) {
          await saveAccount({ id: uuidv4(), ...ba, createdAt: Date.now() });
          added++;
        }
      }
      showSuccess(added > 0 ? `${added} account${added !== 1 ? 's' : ''} imported.` : 'All accounts already exist.');
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Import failed.');
    }
  }, [googleUser]);

  const handleImportFromFile = useCallback(() => {
    setConfirmDialog({
      title: 'Import from File',
      message: 'This will add accounts from the backup file. Existing accounts will not be removed.',
      onConfirm: doImportFromFile,
    });
  }, [doImportFromFile]);

  const showSuccess = (msg: string) => {
    setStatus('success');
    setStatusMessage(msg);
    setTimeout(() => setStatus('idle'), 3000);
  };

  const showError = (msg: string) => {
    setStatus('error');
    setStatusMessage(msg);
    setTimeout(() => setStatus('idle'), 5000);
  };

  const isLoading = status === 'loading';

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <Dialog
        visible={!!confirmDialog}
        title={confirmDialog?.title ?? ''}
        message={confirmDialog?.message}
        onDismiss={() => setConfirmDialog(null)}
        buttons={[
          { text: 'Cancel', style: 'cancel' },
          { text: 'Confirm', onPress: () => confirmDialog?.onConfirm() },
        ]}
      />
      <ScrollView contentContainerStyle={styles.content}>

        {/* Google Drive Section */}
        <SectionHeader title="Google Drive" />
        <View style={styles.section}>
          {googleUser ? (
            <>
              <View style={styles.accountRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {googleUser.name[0].toUpperCase()}
                  </Text>
                </View>
                <View style={styles.accountInfo}>
                  <Text style={styles.accountName}>{googleUser.name}</Text>
                  <Text style={styles.accountEmail}>{googleUser.email}</Text>
                </View>
                <TouchableOpacity onPress={handleSignOut}>
                  <Text style={styles.disconnectText}>Disconnect</Text>
                </TouchableOpacity>
              </View>

              {lastBackupTime && (
                <View style={styles.lastBackupRow}>
                  <Text style={styles.lastBackupText}>
                    Last backup: {lastBackupTime}
                  </Text>
                </View>
              )}

              <View style={styles.divider} />

              <ActionRow
                icon="☁"
                label="Back Up Now"
                sublabel="Encrypt and save to Google Drive"
                onPress={handleBackupToDrive}
                disabled={isLoading}
              />
              <View style={styles.divider} />
              <ActionRow
                icon="⬇"
                label="Restore from Drive"
                sublabel="Download and decrypt your backup"
                onPress={handleRestoreFromDrive}
                disabled={isLoading}
              />
            </>
          ) : isPremium ? (
            <TouchableOpacity
              style={styles.signInBtn}
              onPress={handleSignIn}
              disabled={isLoading}
            >
              <Text style={styles.signInIcon}>G</Text>
              <Text style={styles.signInText}>Sign in with Google</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.signInBtn}
              onPress={() => (navigation as any).navigate('Premium')}
            >
              <Text style={[styles.signInIcon, { color: '#FFD54F' }]}>P</Text>
              <Text style={styles.signInText}>Premium Feature  ·  Upgrade to Enable</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* File Section */}
        <SectionHeader title="Manual Backup" />
        <View style={styles.section}>
          <ActionRow
            icon="↑"
            label="Export to File"
            sublabel="Save backup to Files, Google Drive, email…"
            onPress={handleExportToFile}
            disabled={isLoading}
          />
          <View style={styles.divider} />
          <ActionRow
            icon="↓"
            label="Import from File"
            sublabel="Restore from a previously exported file"
            onPress={handleImportFromFile}
            disabled={isLoading}
          />
        </View>

        {/* Google Authenticator compatibility */}
        <SectionHeader title="Google Authenticator" />
        <View style={styles.section}>
          <ActionRow
            icon="⬆"
            label="Export to Google Authenticator"
            sublabel="Show QR codes to scan in Google Authenticator"
            onPress={() => navigation.navigate('ExportToGA')}
            disabled={isLoading}
          />
          <View style={styles.divider} />
          <ActionRow
            icon="⬇"
            label="Import from Google Authenticator"
            sublabel="Scan Google Authenticator's export QR codes"
            onPress={() => navigation.navigate('AddAccount')}
            disabled={isLoading}
          />
        </View>

        {/* Security note */}
        <SectionHeader title="Security" />
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            Backups are encrypted using a key derived from your Google account ID.
            Only someone signed in to the same Google account can decrypt the backup.
          </Text>
          <Text style={[styles.infoText, { marginTop: Spacing.sm }]}>
            Manual file exports are encrypted with the same key when signed in to Google.
          </Text>
        </View>

        {/* Status */}
        {status !== 'idle' && (
          <View style={[styles.statusBar, status === 'error' && styles.statusBarError, status === 'success' && styles.statusBarSuccess]}>
            {isLoading && <ActivityIndicator size="small" color={Colors.white} style={{ marginRight: Spacing.sm }} />}
            <Text style={styles.statusText}>{statusMessage}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const SectionHeader: React.FC<{ title: string }> = ({ title }) => (
  <Text style={styles.sectionHeader}>{title.toUpperCase()}</Text>
);

interface ActionRowProps {
  icon: string;
  label: string;
  sublabel: string;
  onPress: () => void;
  disabled?: boolean;
}

const ActionRow: React.FC<ActionRowProps> = ({ icon, label, sublabel, onPress, disabled }) => (
  <TouchableOpacity style={styles.actionRow} onPress={onPress} disabled={disabled} activeOpacity={0.6}>
    <Text style={styles.actionIcon}>{icon}</Text>
    <View style={styles.actionText}>
      <Text style={[styles.actionLabel, disabled && styles.textDisabled]}>{label}</Text>
      <Text style={styles.actionSublabel}>{sublabel}</Text>
    </View>
    <Text style={styles.chevron}>›</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.black },
  content: { paddingBottom: Spacing.huge },
  sectionHeader: {
    fontSize: Typography.fontSizeXs,
    fontWeight: '600',
    color: Colors.gray500,
    letterSpacing: 0.8,
    marginTop: Spacing.xl,
    marginBottom: Spacing.xs,
    marginHorizontal: Spacing.lg,
  },
  section: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: BorderRadius.lg,
    marginHorizontal: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  divider: { height: 1, backgroundColor: Colors.border, marginLeft: Spacing.lg },

  // Google account row
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: Colors.gray700,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: Typography.fontSizeLg, color: Colors.white, fontWeight: '600' },
  accountInfo: { flex: 1 },
  accountName: { fontSize: Typography.fontSizeMd, color: Colors.white, fontWeight: '500' },
  accountEmail: { fontSize: Typography.fontSizeXs, color: Colors.gray400 },
  disconnectText: { fontSize: Typography.fontSizeXs, color: Colors.expiring },
  lastBackupRow: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md },
  lastBackupText: { fontSize: Typography.fontSizeXs, color: Colors.gray500 },

  // Sign in button
  signInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  signInIcon: {
    fontSize: 20,
    fontWeight: '700',
    color: '#4285F4',
  },
  signInText: {
    fontSize: Typography.fontSizeMd,
    color: Colors.white,
    fontWeight: '500',
  },

  // Action rows
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  actionIcon: { fontSize: 18, color: Colors.gray300, width: 24, textAlign: 'center' },
  actionText: { flex: 1 },
  actionLabel: { fontSize: Typography.fontSizeMd, color: Colors.white },
  actionSublabel: { fontSize: Typography.fontSizeXs, color: Colors.gray500, marginTop: 2 },
  chevron: { fontSize: 20, color: Colors.gray600 },
  textDisabled: { color: Colors.gray600 },

  // Info box
  infoBox: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.md,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  infoText: { fontSize: Typography.fontSizeXs, color: Colors.gray500, lineHeight: 18 },

  // Status bar
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.xl,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.gray800,
  },
  statusBarError: { backgroundColor: '#3B1212' },
  statusBarSuccess: { backgroundColor: '#0F2E1A' },
  statusText: { fontSize: Typography.fontSizeSm, color: Colors.white, flex: 1 },
});
