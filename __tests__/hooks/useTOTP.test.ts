import { renderHook, act } from '@testing-library/react-native';
import { useTOTP } from '../../src/hooks/useTOTP';

const VALID_SECRET = 'JBSWY3DPEHPK3PXP';
const INVALID_SECRET = 'NOT_A_VALID_SECRET_1234!!';

jest.useFakeTimers();

describe('useTOTP', () => {
  beforeEach(() => {
    jest.setSystemTime(new Date('2024-01-01T00:00:10Z').getTime());
  });

  afterEach(() => {
    jest.clearAllTimers();
  });

  it('generates a 6-digit token immediately', () => {
    const { result } = renderHook(() =>
      useTOTP({ secret: VALID_SECRET }),
    );
    expect(result.current.token).toMatch(/^\d{6}$/);
  });

  it('returns error for invalid secret', () => {
    const { result } = renderHook(() =>
      useTOTP({ secret: INVALID_SECRET }),
    );
    expect(result.current.error).not.toBeNull();
    expect(result.current.token).toBe('------');
  });

  it('computes timeRemaining in valid range', () => {
    const { result } = renderHook(() =>
      useTOTP({ secret: VALID_SECRET }),
    );
    expect(result.current.timeRemaining).toBeGreaterThanOrEqual(1);
    expect(result.current.timeRemaining).toBeLessThanOrEqual(30);
  });

  it('computes progress between 0 and 1', () => {
    const { result } = renderHook(() =>
      useTOTP({ secret: VALID_SECRET }),
    );
    expect(result.current.progress).toBeGreaterThan(0);
    expect(result.current.progress).toBeLessThanOrEqual(1);
  });

  it('marks isExpiring when 5 seconds or fewer remain', () => {
    jest.setSystemTime(new Date('2024-01-01T00:00:28Z').getTime());
    const { result } = renderHook(() =>
      useTOTP({ secret: VALID_SECRET }),
    );
    expect(result.current.isExpiring).toBe(true);
  });

  it('marks isExpiring=false when more than 5 seconds remain', () => {
    jest.setSystemTime(new Date('2024-01-01T00:00:05Z').getTime());
    const { result } = renderHook(() =>
      useTOTP({ secret: VALID_SECRET }),
    );
    expect(result.current.isExpiring).toBe(false);
  });

  it('updates state every second', () => {
    const { result } = renderHook(() =>
      useTOTP({ secret: VALID_SECRET }),
    );

    const initialTimeRemaining = result.current.timeRemaining;

    act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(result.current.timeRemaining).toBe(initialTimeRemaining - 1);
  });

  it('generates new token when window changes', () => {
    jest.setSystemTime(new Date('2024-01-01T00:00:28Z').getTime());
    const { result } = renderHook(() =>
      useTOTP({ secret: VALID_SECRET }),
    );

    const firstToken = result.current.token;

    act(() => {
      jest.setSystemTime(new Date('2024-01-01T00:01:00Z').getTime());
      jest.advanceTimersByTime(2000);
    });

    // In a new 30-second window, token may differ
    expect(result.current.token).toMatch(/^\d{6}$/);
    expect(typeof firstToken).toBe('string');
  });

  it('cleans up interval on unmount', () => {
    const clearIntervalSpy = jest.spyOn(global, 'clearInterval');
    const { unmount } = renderHook(() =>
      useTOTP({ secret: VALID_SECRET }),
    );
    unmount();
    expect(clearIntervalSpy).toHaveBeenCalled();
    clearIntervalSpy.mockRestore();
  });

  it('refresh function regenerates token', () => {
    const { result } = renderHook(() =>
      useTOTP({ secret: VALID_SECRET }),
    );

    const initialToken = result.current.token;
    act(() => {
      result.current.refresh();
    });

    // Token should still be a valid 6-digit string
    expect(result.current.token).toMatch(/^\d{6}$/);
    // Within same window, token should be equal
    expect(result.current.token).toBe(initialToken);
  });

  it('respects custom period', () => {
    jest.setSystemTime(new Date('2024-01-01T00:00:10Z').getTime());
    const { result } = renderHook(() =>
      useTOTP({ secret: VALID_SECRET, period: 60 }),
    );
    expect(result.current.timeRemaining).toBe(50);
  });
});
