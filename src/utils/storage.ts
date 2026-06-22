import * as SecureStore from 'expo-secure-store';
import { Account, AppSettings } from '../types';

const KEYS = {
  ACCOUNT_IDS: 'auth_account_ids',
  ACCOUNT_PREFIX: 'auth_account_',
  SETTINGS: 'auth_settings',
} as const;

async function secureGet(key: string): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function secureSet(key: string, value: string): Promise<void> {
  await SecureStore.setItemAsync(key, value);
}

async function secureDelete(key: string): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch {
    // Key may not exist
  }
}

// ─── Accounts ────────────────────────────────────────────────────────────────

export async function loadAccounts(): Promise<Account[]> {
  const raw = await secureGet(KEYS.ACCOUNT_IDS);
  if (!raw) return [];

  let ids: string[];
  try {
    ids = JSON.parse(raw) as string[];
  } catch {
    return [];
  }

  const accounts: Account[] = [];
  for (const id of ids) {
    const accountRaw = await secureGet(`${KEYS.ACCOUNT_PREFIX}${id}`);
    if (accountRaw) {
      try {
        accounts.push(JSON.parse(accountRaw) as Account);
      } catch {
        // Skip malformed entries
      }
    }
  }

  return accounts.sort((a, b) => {
    const orderA = a.sortOrder ?? a.createdAt;
    const orderB = b.sortOrder ?? b.createdAt;
    return orderA - orderB;
  });
}

export async function saveAccount(account: Account): Promise<void> {
  await secureSet(`${KEYS.ACCOUNT_PREFIX}${account.id}`, JSON.stringify(account));

  const raw = await secureGet(KEYS.ACCOUNT_IDS);
  let ids: string[] = [];
  if (raw) {
    try {
      ids = JSON.parse(raw) as string[];
    } catch {
      ids = [];
    }
  }

  if (!ids.includes(account.id)) {
    ids.push(account.id);
    await secureSet(KEYS.ACCOUNT_IDS, JSON.stringify(ids));
  }
}

export async function updateAccount(account: Account): Promise<void> {
  await secureSet(`${KEYS.ACCOUNT_PREFIX}${account.id}`, JSON.stringify(account));
}

export async function deleteAccount(id: string): Promise<void> {
  await secureDelete(`${KEYS.ACCOUNT_PREFIX}${id}`);

  const raw = await secureGet(KEYS.ACCOUNT_IDS);
  if (!raw) return;

  try {
    const ids = (JSON.parse(raw) as string[]).filter((existingId) => existingId !== id);
    await secureSet(KEYS.ACCOUNT_IDS, JSON.stringify(ids));
  } catch {
    await secureDelete(KEYS.ACCOUNT_IDS);
  }
}

export async function reorderAccounts(orderedIds: string[]): Promise<void> {
  await secureSet(KEYS.ACCOUNT_IDS, JSON.stringify(orderedIds));
  for (let i = 0; i < orderedIds.length; i++) {
    const raw = await secureGet(`${KEYS.ACCOUNT_PREFIX}${orderedIds[i]}`);
    if (raw) {
      try {
        const account = JSON.parse(raw) as Account;
        account.sortOrder = i;
        await secureSet(`${KEYS.ACCOUNT_PREFIX}${account.id}`, JSON.stringify(account));
      } catch {
        // Skip
      }
    }
  }
}

// ─── Settings ────────────────────────────────────────────────────────────────

const defaultSettings: AppSettings = {
  biometricEnabled: false,
  pinEnabled: false,
  autoLockSeconds: 0,
  hasOnboarded: false,
};

export async function loadSettings(): Promise<AppSettings> {
  const raw = await secureGet(KEYS.SETTINGS);
  if (!raw) return { ...defaultSettings };

  try {
    return { ...defaultSettings, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return { ...defaultSettings };
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await secureSet(KEYS.SETTINGS, JSON.stringify(settings));
}

export async function clearAllData(): Promise<void> {
  const raw = await secureGet(KEYS.ACCOUNT_IDS);
  if (raw) {
    try {
      const ids = JSON.parse(raw) as string[];
      for (const id of ids) {
        await secureDelete(`${KEYS.ACCOUNT_PREFIX}${id}`);
      }
    } catch {
      // Best effort
    }
  }
  await secureDelete(KEYS.ACCOUNT_IDS);
  await secureDelete(KEYS.SETTINGS);
}
