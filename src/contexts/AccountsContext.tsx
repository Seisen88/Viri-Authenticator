import React, { createContext, useContext, ReactNode } from 'react';
import { useAccounts } from '../hooks/useAccounts';

type AccountsContextType = ReturnType<typeof useAccounts>;

const AccountsContext = createContext<AccountsContextType | null>(null);

export function AccountsProvider({ children }: { children: ReactNode }) {
  const value = useAccounts();
  return <AccountsContext.Provider value={value}>{children}</AccountsContext.Provider>;
}

export function useAccountsContext(): AccountsContextType {
  const ctx = useContext(AccountsContext);
  if (!ctx) throw new Error('useAccountsContext must be used within AccountsProvider');
  return ctx;
}
