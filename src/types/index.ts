export interface Account {
  id: string;
  issuer: string;
  label: string;
  secret: string;
  algorithm: 'SHA1' | 'SHA256' | 'SHA512';
  digits: 6 | 8;
  period: 30 | 60;
  createdAt: number;
  sortOrder?: number;
  // OTP type
  type?: 'totp' | 'hotp';
  counter?: number;
  // Personalisation
  isFavorite?: boolean;
  notes?: string;
  color?: string;
}

export interface TOTPState {
  token: string;
  nextToken: string;
  timeRemaining: number;
  progress: number;
  isExpiring: boolean;
}

export interface AppSettings {
  biometricEnabled: boolean;
  pinEnabled: boolean;
  pinHash?: string;
  pinSalt?: string;
  autoLockSeconds: number;
  hasOnboarded: boolean;
  theme?: 'dark' | 'light' | 'system';
  lastBackupAt?: number;
  appIcon?: string;
}

export interface ParsedOTPUri {
  type: 'totp' | 'hotp';
  issuer: string;
  label: string;
  secret: string;
  algorithm: 'SHA1' | 'SHA256' | 'SHA512';
  digits: 6 | 8;
  period: 30 | 60;
  counter?: number;
}

export type RootStackParamList = {
  Onboarding: undefined;
  Home: undefined;
  AddAccount: undefined;
  Settings: undefined;
  SetupPIN: { mode: 'create' | 'change' | 'disable' };
  EditAccount: { account: Account };
  Backup: undefined;
  ExportToGA: undefined;
  Premium: undefined;
  AppIcon: undefined;
};
