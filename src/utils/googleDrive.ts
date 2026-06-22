import * as Crypto from 'expo-crypto';

export interface GoogleUser {
  id: string;
  email: string;
  name: string;
}

export interface DriveTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
}

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const BACKUP_FILENAME = 'authenticator_backup.json';

// ─── Auth ────────────────────────────────────────────────────────────────────

export async function getGoogleUser(accessToken: string): Promise<GoogleUser> {
  const response = await fetch(
    'https://www.googleapis.com/oauth2/v3/userinfo',
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );
  if (!response.ok) throw new Error('Failed to fetch Google user info.');
  const data = await response.json();
  return { id: data.sub, email: data.email, name: data.name };
}

// ─── Encryption key derived from Google user ID ───────────────────────────

export async function deriveBackupKey(googleUserId: string): Promise<string> {
  return Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${googleUserId}:authenticator-backup-v1:do-not-share`,
  );
}

// ─── XOR cipher (key is SHA-256 hex, repeated to match data length) ──────────

function xorEncrypt(data: string, keyHex: string): string {
  const keyBytes = hexToBytes(keyHex);
  const dataBytes = new TextEncoder().encode(data);
  const result = new Uint8Array(dataBytes.length);
  for (let i = 0; i < dataBytes.length; i++) {
    result[i] = dataBytes[i] ^ keyBytes[i % keyBytes.length];
  }
  return bytesToBase64(result);
}

function xorDecrypt(base64Data: string, keyHex: string): string {
  const keyBytes = hexToBytes(keyHex);
  const dataBytes = base64ToBytes(base64Data);
  const result = new Uint8Array(dataBytes.length);
  for (let i = 0; i < dataBytes.length; i++) {
    result[i] = dataBytes[i] ^ keyBytes[i % keyBytes.length];
  }
  return new TextDecoder().decode(result);
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.slice(i, i + 2), 16);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encryptBackup(json: string, keyHex: string): string {
  return xorEncrypt(json, keyHex);
}

export function decryptBackup(encrypted: string, keyHex: string): string {
  return xorDecrypt(encrypted, keyHex);
}

// ─── Google Drive file operations ─────────────────────────────────────────

async function findBackupFile(accessToken: string): Promise<string | null> {
  const query = encodeURIComponent(
    `name='${BACKUP_FILENAME}' and trashed=false and 'appDataFolder' in parents`,
  );
  const url = `${DRIVE_API}/files?q=${query}&spaces=appDataFolder&fields=files(id,name,modifiedTime)`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) throw new Error('Failed to search Google Drive.');
  const data = await response.json();
  return data.files?.[0]?.id ?? null;
}

export async function uploadBackupToDrive(
  accessToken: string,
  content: string,
  existingFileId?: string | null,
): Promise<string> {
  const metadata = {
    name: BACKUP_FILENAME,
    parents: existingFileId ? undefined : ['appDataFolder'],
  };

  const boundary = 'viri_backup_boundary';
  const metaJson = JSON.stringify(metadata);
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metaJson}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--`;

  const url = existingFileId
    ? `${DRIVE_UPLOAD}/files/${existingFileId}?uploadType=multipart`
    : `${DRIVE_UPLOAD}/files?uploadType=multipart`;

  const method = existingFileId ? 'PATCH' : 'POST';

  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Google Drive upload failed: ${err}`);
  }

  const result = await response.json();
  return result.id;
}

export async function downloadBackupFromDrive(accessToken: string): Promise<string | null> {
  const fileId = await findBackupFile(accessToken);
  if (!fileId) return null;

  const response = await fetch(`${DRIVE_API}/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) throw new Error('Failed to download backup from Google Drive.');
  return response.text();
}

export async function getBackupMetadata(accessToken: string): Promise<{ modifiedTime: string } | null> {
  const query = encodeURIComponent(
    `name='${BACKUP_FILENAME}' and trashed=false and 'appDataFolder' in parents`,
  );
  const url = `${DRIVE_API}/files?q=${query}&spaces=appDataFolder&fields=files(id,modifiedTime)`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) return null;
  const data = await response.json();
  const file = data.files?.[0];
  return file ? { modifiedTime: file.modifiedTime } : null;
}

export { findBackupFile };
