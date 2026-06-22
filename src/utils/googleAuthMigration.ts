/**
 * Google Authenticator Migration Format
 *
 * GA uses a protobuf-encoded payload in the URL:
 *   otpauth-migration://offline?data=<base64-encoded-proto>
 *
 * We implement a minimal protobuf encoder/decoder for this specific schema
 * without requiring a full protobuf library.
 */

import { Account } from '../types';

// ─── Enums (must match Google Authenticator's proto definition) ───────────────

const Algorithm = { SHA1: 1, SHA256: 2, SHA512: 3 } as const;
const DigitCount = { SIX: 1, EIGHT: 2 } as const;
const OtpType = { HOTP: 1, TOTP: 2 } as const;

const MAX_ACCOUNTS_PER_QR = 10;

export interface MigrationAccount {
  secret: Uint8Array;
  name: string;
  issuer: string;
  algorithm: number;
  digits: number;
  type: number;
  counter: number;
}

export interface MigrationPayload {
  accounts: MigrationAccount[];
  version: number;
  batchSize: number;
  batchIndex: number;
  batchId: number;
}

// ─── Base32 ────────────────────────────────────────────────────────────────

const B32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Decode(input: string): Uint8Array {
  const normalized = input.toUpperCase().replace(/=+$/, '').replace(/\s/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const char of normalized) {
    const idx = B32_CHARS.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(bytes);
}

export function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let result = '';

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      result += B32_CHARS[(value >>> (bits - 5)) & 0x1f];
      bits -= 5;
    }
  }
  if (bits > 0) {
    result += B32_CHARS[(value << (5 - bits)) & 0x1f];
  }
  return result;
}

// ─── Base64 ───────────────────────────────────────────────────────────────

function base64ToBytes(b64: string): Uint8Array {
  const standard = b64.replace(/-/g, '+').replace(/_/g, '/');
  const padded = standard + '='.repeat((4 - (standard.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((b) => (binary += String.fromCharCode(b)));
  return btoa(binary);
}

// ─── Minimal Protobuf decoder ─────────────────────────────────────────────

function readVarint(bytes: Uint8Array, offset: number): { value: number; offset: number } {
  let result = 0;
  let shift = 0;
  while (offset < bytes.length) {
    const byte = bytes[offset++];
    result |= (byte & 0x7f) << shift;
    shift += 7;
    if ((byte & 0x80) === 0) break;
  }
  return { value: result, offset };
}

function readLengthDelimited(bytes: Uint8Array, offset: number): { data: Uint8Array; offset: number } {
  const { value: length, offset: newOffset } = readVarint(bytes, offset);
  return { data: bytes.slice(newOffset, newOffset + length), offset: newOffset + length };
}

function decodeOtpParameters(bytes: Uint8Array): MigrationAccount {
  const account: MigrationAccount = {
    secret: new Uint8Array(0),
    name: '',
    issuer: '',
    algorithm: Algorithm.SHA1,
    digits: DigitCount.SIX,
    type: OtpType.TOTP,
    counter: 0,
  };

  let offset = 0;
  while (offset < bytes.length) {
    const { value: tag, offset: o1 } = readVarint(bytes, offset);
    offset = o1;
    const fieldNumber = tag >> 3;
    const wireType = tag & 0x07;

    if (wireType === 2) {
      const { data, offset: o2 } = readLengthDelimited(bytes, offset);
      offset = o2;
      if (fieldNumber === 1) account.secret = data;
      else if (fieldNumber === 2) account.name = new TextDecoder().decode(data);
      else if (fieldNumber === 3) account.issuer = new TextDecoder().decode(data);
    } else if (wireType === 0) {
      const { value, offset: o2 } = readVarint(bytes, offset);
      offset = o2;
      if (fieldNumber === 4) account.algorithm = value;
      else if (fieldNumber === 5) account.digits = value;
      else if (fieldNumber === 6) account.type = value;
      else if (fieldNumber === 7) account.counter = value;
    } else {
      break;
    }
  }
  return account;
}

function decodeMigrationPayload(bytes: Uint8Array): MigrationPayload {
  const payload: MigrationPayload = {
    accounts: [],
    version: 1,
    batchSize: 1,
    batchIndex: 0,
    batchId: 0,
  };

  let offset = 0;
  while (offset < bytes.length) {
    const { value: tag, offset: o1 } = readVarint(bytes, offset);
    offset = o1;
    const fieldNumber = tag >> 3;
    const wireType = tag & 0x07;

    if (wireType === 2) {
      const { data, offset: o2 } = readLengthDelimited(bytes, offset);
      offset = o2;
      if (fieldNumber === 1) payload.accounts.push(decodeOtpParameters(data));
    } else if (wireType === 0) {
      const { value, offset: o2 } = readVarint(bytes, offset);
      offset = o2;
      if (fieldNumber === 2) payload.version = value;
      else if (fieldNumber === 3) payload.batchSize = value;
      else if (fieldNumber === 4) payload.batchIndex = value;
      else if (fieldNumber === 5) payload.batchId = value;
    } else {
      break;
    }
  }
  return payload;
}

// ─── Minimal Protobuf encoder ─────────────────────────────────────────────

function encodeVarint(value: number): number[] {
  const bytes: number[] = [];
  while (value > 0x7f) {
    bytes.push((value & 0x7f) | 0x80);
    value >>>= 7;
  }
  bytes.push(value & 0x7f);
  return bytes;
}

function encodeLengthDelimited(fieldNumber: number, data: Uint8Array): number[] {
  const tag = (fieldNumber << 3) | 2;
  return [...encodeVarint(tag), ...encodeVarint(data.length), ...data];
}

function encodeVarintField(fieldNumber: number, value: number): number[] {
  if (value === 0) return [];
  const tag = (fieldNumber << 3) | 0;
  return [...encodeVarint(tag), ...encodeVarint(value)];
}

function encodeStringField(fieldNumber: number, value: string): number[] {
  if (!value) return [];
  const data = new TextEncoder().encode(value);
  return encodeLengthDelimited(fieldNumber, data);
}

function encodeOtpParameters(account: MigrationAccount): Uint8Array {
  const bytes: number[] = [
    ...encodeLengthDelimited(1, account.secret),
    ...encodeStringField(2, account.name),
    ...encodeStringField(3, account.issuer),
    ...encodeVarintField(4, account.algorithm),
    ...encodeVarintField(5, account.digits),
    ...encodeVarintField(6, account.type),
    ...encodeVarintField(7, account.counter),
  ];
  return new Uint8Array(bytes);
}

function encodeMigrationPayload(payload: MigrationPayload): Uint8Array {
  const bytes: number[] = [];

  for (const account of payload.accounts) {
    const accountBytes = encodeOtpParameters(account);
    bytes.push(...encodeLengthDelimited(1, accountBytes));
  }

  bytes.push(...encodeVarintField(2, payload.version));
  bytes.push(...encodeVarintField(3, payload.batchSize));
  bytes.push(...encodeVarintField(4, payload.batchIndex));
  bytes.push(...encodeVarintField(5, payload.batchId));

  return new Uint8Array(bytes);
}

// ─── Public API ───────────────────────────────────────────────────────────

export function parseGoogleAuthMigrationUrl(url: string): Account[] {
  if (!url.startsWith('otpauth-migration://')) {
    throw new Error('Not a Google Authenticator migration URL.');
  }

  const dataParam = url.split('?data=')[1];
  if (!dataParam) throw new Error('Missing data parameter in migration URL.');

  const decoded = decodeURIComponent(dataParam);
  const bytes = base64ToBytes(decoded);
  const payload = decodeMigrationPayload(bytes);

  const accounts: Account[] = [];

  for (const ma of payload.accounts) {
    if (ma.type !== OtpType.TOTP) continue;

    const secret = base32Encode(ma.secret);
    const algorithm: 'SHA1' | 'SHA256' | 'SHA512' =
      ma.algorithm === Algorithm.SHA256 ? 'SHA256' :
      ma.algorithm === Algorithm.SHA512 ? 'SHA512' : 'SHA1';
    const digits: 6 | 8 = ma.digits === DigitCount.EIGHT ? 8 : 6;

    const issuer = ma.issuer || extractIssuerFromName(ma.name);
    const label = cleanLabel(ma.name, ma.issuer);

    accounts.push({
      id: '',
      issuer: issuer || 'Unknown',
      label: label || issuer || 'Unknown',
      secret,
      algorithm,
      digits,
      period: 30,
      createdAt: Date.now(),
    });
  }

  if (accounts.length === 0) {
    throw new Error('No TOTP accounts found in this QR code. HOTP accounts are not supported.');
  }

  return accounts;
}

export function buildGoogleAuthMigrationUrls(accounts: Account[]): string[] {
  const batchId = Math.floor(Math.random() * 0xffffffff);
  const batches: Account[][] = [];

  for (let i = 0; i < accounts.length; i += MAX_ACCOUNTS_PER_QR) {
    batches.push(accounts.slice(i, i + MAX_ACCOUNTS_PER_QR));
  }

  return batches.map((batch, batchIndex) => {
    const migrationAccounts: MigrationAccount[] = batch.map((a) => ({
      secret: base32Decode(a.secret),
      name: a.label ? `${a.issuer}:${a.label}` : a.issuer,
      issuer: a.issuer,
      algorithm: a.algorithm === 'SHA256' ? Algorithm.SHA256 :
                 a.algorithm === 'SHA512' ? Algorithm.SHA512 : Algorithm.SHA1,
      digits: a.digits === 8 ? DigitCount.EIGHT : DigitCount.SIX,
      type: OtpType.TOTP,
      counter: 0,
    }));

    const payload: MigrationPayload = {
      accounts: migrationAccounts,
      version: 1,
      batchSize: batches.length,
      batchIndex,
      batchId,
    };

    const encoded = encodeMigrationPayload(payload);
    const base64Data = encodeURIComponent(bytesToBase64(encoded));
    return `otpauth-migration://offline?data=${base64Data}`;
  });
}

function extractIssuerFromName(name: string): string {
  const colonIdx = name.indexOf(':');
  return colonIdx !== -1 ? name.slice(0, colonIdx).trim() : '';
}

function cleanLabel(name: string, issuer: string): string {
  const colonIdx = name.indexOf(':');
  if (colonIdx !== -1) return name.slice(colonIdx + 1).trim();
  if (issuer && name.startsWith(issuer)) return name.slice(issuer.length).trim();
  return name;
}
