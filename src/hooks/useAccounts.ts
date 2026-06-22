import { useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Account } from '../types';
import { loadAccounts, saveAccount, deleteAccount, updateAccount, reorderAccounts } from '../utils/storage';
import { normalizeSecret } from '../utils/totp';

interface UseAccountsResult {
  accounts: Account[];
  isLoading: boolean;
  error: string | null;
  addAccount: (params: Omit<Account, 'id' | 'createdAt'>) => Promise<Account>;
  addMultipleAccounts: (params: Omit<Account, 'id' | 'createdAt'>[]) => Promise<number>;
  removeAccount: (id: string) => Promise<void>;
  removeAccounts: (ids: string[]) => Promise<void>;
  editAccount: (account: Account) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  reorder: (orderedIds: string[]) => Promise<void>;
  refreshAccounts: () => Promise<void>;
}

export function useAccounts(): UseAccountsResult {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAccounts = useCallback(async () => {
    try {
      setError(null);
      const loaded = await loadAccounts();
      setAccounts(loaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load accounts.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { refreshAccounts(); }, [refreshAccounts]);

  const addAccount = useCallback(async (params: Omit<Account, 'id' | 'createdAt'>): Promise<Account> => {
    const account: Account = {
      ...params,
      id: uuidv4(),
      secret: normalizeSecret(params.secret),
      createdAt: Date.now(),
    };
    await saveAccount(account);
    setAccounts((prev) => [...prev, account]);
    return account;
  }, []);

  const addMultipleAccounts = useCallback(async (params: Omit<Account, 'id' | 'createdAt'>[]): Promise<number> => {
    const newAccounts: Account[] = [];
    for (const p of params) {
      const account: Account = { ...p, id: uuidv4(), secret: normalizeSecret(p.secret), createdAt: Date.now() };
      await saveAccount(account);
      newAccounts.push(account);
    }
    setAccounts((prev) => [...prev, ...newAccounts]);
    return newAccounts.length;
  }, []);

  const removeAccount = useCallback(async (id: string) => {
    await deleteAccount(id);
    setAccounts((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const removeAccounts = useCallback(async (ids: string[]) => {
    for (const id of ids) await deleteAccount(id);
    const idSet = new Set(ids);
    setAccounts((prev) => prev.filter((a) => !idSet.has(a.id)));
  }, []);

  const editAccount = useCallback(async (account: Account) => {
    await updateAccount(account);
    setAccounts((prev) => prev.map((a) => (a.id === account.id ? account : a)));
  }, []);

  const toggleFavorite = useCallback(async (id: string) => {
    setAccounts((prev) => {
      const updated = prev.map((a) => a.id === id ? { ...a, isFavorite: !a.isFavorite } : a);
      const target = updated.find((a) => a.id === id);
      if (target) updateAccount(target).catch(() => {});
      return updated;
    });
  }, []);

  const reorder = useCallback(async (orderedIds: string[]) => {
    await reorderAccounts(orderedIds);
    setAccounts((prev) => {
      const map = new Map(prev.map((a) => [a.id, a]));
      return orderedIds.map((id, i) => ({ ...map.get(id)!, sortOrder: i })).filter(Boolean);
    });
  }, []);

  return {
    accounts, isLoading, error,
    addAccount, addMultipleAccounts,
    removeAccount, removeAccounts,
    editAccount, toggleFavorite, reorder,
    refreshAccounts,
  };
}
