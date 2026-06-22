import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Account } from '../types';

const BACKUP_VERSION = 1;
const BACKUP_MAGIC = 'AUTHAPP_BACKUP';
const BACKUP_FILE_EXT = 'authbak';

export interface BackupPayload {
  magic: string;
  version: number;
  createdAt: number;
  accountCount: number;
  data: string;
}

export interface BackupAccount {
  issuer: string;
  label: string;
  secret: string;
  algorithm: string;
  digits: number;
  period: number;
}

// ─── Serialize / Deserialize ──────────────────────────────────────────────

export function serializeAccounts(accounts: Account[]): string {
  const payload: BackupAccount[] = accounts.map((a) => ({
    issuer: a.issuer,
    label: a.label,
    secret: a.secret,
    algorithm: a.algorithm,
    digits: a.digits,
    period: a.period,
  }));
  return JSON.stringify(payload);
}

export function deserializeAccounts(json: string): BackupAccount[] {
  const parsed = JSON.parse(json) as BackupAccount[];
  if (!Array.isArray(parsed)) throw new Error('Invalid backup format.');

  return parsed.map((a) => {
    if (!a.issuer || !a.label || !a.secret) {
      throw new Error('Backup contains invalid account data.');
    }
    return {
      issuer: String(a.issuer),
      label: String(a.label),
      secret: String(a.secret),
      algorithm: (['SHA1', 'SHA256', 'SHA512'].includes(a.algorithm) ? a.algorithm : 'SHA1') as 'SHA1' | 'SHA256' | 'SHA512',
      digits: (a.digits === 8 ? 8 : 6) as 6 | 8,
      period: (a.period === 60 ? 60 : 30) as 30 | 60,
    };
  });
}

// ─── Build / Parse backup envelope ───────────────────────────────────────

export function buildBackupEnvelope(encryptedData: string, accountCount: number): string {
  const payload: BackupPayload = {
    magic: BACKUP_MAGIC,
    version: BACKUP_VERSION,
    createdAt: Date.now(),
    accountCount,
    data: encryptedData,
  };
  return JSON.stringify(payload);
}

export function parseBackupEnvelope(raw: string): BackupPayload {
  let payload: BackupPayload;
  try {
    payload = JSON.parse(raw) as BackupPayload;
  } catch {
    throw new Error('The selected file is not a valid backup.');
  }

  if (payload.magic !== BACKUP_MAGIC) {
    throw new Error('This file was not created by this app.');
  }
  if (payload.version !== BACKUP_VERSION) {
    throw new Error(`Unsupported backup version: ${payload.version}.`);
  }
  if (!payload.data) {
    throw new Error('Backup file is empty or corrupted.');
  }

  return payload;
}

// ─── File export / import ─────────────────────────────────────────────────

export async function exportBackupToFile(backupJson: string): Promise<void> {
  const filename = `authenticator-backup-${new Date().toISOString().slice(0, 10)}.${BACKUP_FILE_EXT}`;
  const uri = `${FileSystem.cacheDirectory}${filename}`;

  await FileSystem.writeAsStringAsync(uri, backupJson, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(uri, {
    mimeType: 'application/json',
    dialogTitle: 'Save your authenticator backup',
    UTI: 'public.json',
  });
}

export async function importBackupFromFile(): Promise<string> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', '*/*'],
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.[0]) {
    throw new Error('No file selected.');
  }

  const uri = result.assets[0].uri;
  const content = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  return content;
}
