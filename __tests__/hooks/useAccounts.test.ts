import { renderHook, act, waitFor } from '@testing-library/react-native';
import { useAccounts } from '../../src/hooks/useAccounts';
import * as storage from '../../src/utils/storage';
import { Account } from '../../src/types';

jest.mock('../../src/utils/storage');

const mockStorage = storage as jest.Mocked<typeof storage>;

const mockAccount: Account = {
  id: 'test-id-1',
  issuer: 'GitHub',
  label: 'user@example.com',
  secret: 'JBSWY3DPEHPK3PXP',
  algorithm: 'SHA1',
  digits: 6,
  period: 30,
  createdAt: 1704067200000,
};

describe('useAccounts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStorage.loadAccounts.mockResolvedValue([]);
    mockStorage.saveAccount.mockResolvedValue(undefined);
    mockStorage.deleteAccount.mockResolvedValue(undefined);
  });

  describe('initialization', () => {
    it('starts with loading=true', () => {
      mockStorage.loadAccounts.mockReturnValue(new Promise(() => {}));
      const { result } = renderHook(() => useAccounts());
      expect(result.current.isLoading).toBe(true);
    });

    it('loads accounts on mount', async () => {
      mockStorage.loadAccounts.mockResolvedValue([mockAccount]);
      const { result } = renderHook(() => useAccounts());

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.accounts).toHaveLength(1);
      expect(result.current.accounts[0].id).toBe('test-id-1');
    });

    it('sets isLoading=false after load', async () => {
      const { result } = renderHook(() => useAccounts());
      await waitFor(() => expect(result.current.isLoading).toBe(false));
    });

    it('handles load failure with error state', async () => {
      mockStorage.loadAccounts.mockRejectedValue(new Error('Storage unavailable'));
      const { result } = renderHook(() => useAccounts());

      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.error).toContain('Storage unavailable');
      expect(result.current.accounts).toHaveLength(0);
    });
  });

  describe('addAccount', () => {
    it('adds an account to the list', async () => {
      const { result } = renderHook(() => useAccounts());
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.addAccount({
          issuer: 'GitHub',
          label: 'user@example.com',
          secret: 'JBSWY3DPEHPK3PXP',
          algorithm: 'SHA1',
          digits: 6,
          period: 30,
        });
      });

      expect(result.current.accounts).toHaveLength(1);
      expect(result.current.accounts[0].issuer).toBe('GitHub');
    });

    it('normalizes the secret key to uppercase', async () => {
      const { result } = renderHook(() => useAccounts());
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      let added: Account | undefined;
      await act(async () => {
        added = await result.current.addAccount({
          issuer: 'Test',
          label: 'user',
          secret: 'jbswy3dpehpk3pxp',
          algorithm: 'SHA1',
          digits: 6,
          period: 30,
        });
      });

      expect(added?.secret).toBe('JBSWY3DPEHPK3PXP');
    });

    it('assigns a unique id to each account', async () => {
      const { result } = renderHook(() => useAccounts());
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.addAccount({
          issuer: 'A',
          label: 'a@a.com',
          secret: 'JBSWY3DPEHPK3PXP',
          algorithm: 'SHA1',
          digits: 6,
          period: 30,
        });
        await result.current.addAccount({
          issuer: 'B',
          label: 'b@b.com',
          secret: 'JBSWY3DPEHPK3PXP',
          algorithm: 'SHA1',
          digits: 6,
          period: 30,
        });
      });

      const ids = result.current.accounts.map((a) => a.id);
      expect(new Set(ids).size).toBe(2);
    });

    it('persists account to storage', async () => {
      const { result } = renderHook(() => useAccounts());
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      await act(async () => {
        await result.current.addAccount({
          issuer: 'GitHub',
          label: 'user@example.com',
          secret: 'JBSWY3DPEHPK3PXP',
          algorithm: 'SHA1',
          digits: 6,
          period: 30,
        });
      });

      expect(mockStorage.saveAccount).toHaveBeenCalledTimes(1);
    });
  });

  describe('removeAccount', () => {
    it('removes an account from the list', async () => {
      mockStorage.loadAccounts.mockResolvedValue([mockAccount]);
      const { result } = renderHook(() => useAccounts());
      await waitFor(() => expect(result.current.accounts).toHaveLength(1));

      await act(async () => {
        await result.current.removeAccount('test-id-1');
      });

      expect(result.current.accounts).toHaveLength(0);
    });

    it('calls deleteAccount in storage', async () => {
      mockStorage.loadAccounts.mockResolvedValue([mockAccount]);
      const { result } = renderHook(() => useAccounts());
      await waitFor(() => expect(result.current.accounts).toHaveLength(1));

      await act(async () => {
        await result.current.removeAccount('test-id-1');
      });

      expect(mockStorage.deleteAccount).toHaveBeenCalledWith('test-id-1');
    });

    it('does not affect other accounts', async () => {
      const account2: Account = { ...mockAccount, id: 'test-id-2', issuer: 'Google' };
      mockStorage.loadAccounts.mockResolvedValue([mockAccount, account2]);
      const { result } = renderHook(() => useAccounts());
      await waitFor(() => expect(result.current.accounts).toHaveLength(2));

      await act(async () => {
        await result.current.removeAccount('test-id-1');
      });

      expect(result.current.accounts).toHaveLength(1);
      expect(result.current.accounts[0].id).toBe('test-id-2');
    });
  });

  describe('refreshAccounts', () => {
    it('reloads accounts from storage', async () => {
      mockStorage.loadAccounts
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([mockAccount]);

      const { result } = renderHook(() => useAccounts());
      await waitFor(() => expect(result.current.isLoading).toBe(false));
      expect(result.current.accounts).toHaveLength(0);

      await act(async () => {
        await result.current.refreshAccounts();
      });

      expect(result.current.accounts).toHaveLength(1);
    });
  });
});
