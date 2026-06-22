import { useState, useEffect, useCallback, useRef } from 'react';
import { TOTPState } from '../types';
import { generateTOTP, generateHOTP, computeTOTPState } from '../utils/totp';

interface UseTOTPOptions {
  secret: string;
  algorithm?: 'SHA1' | 'SHA256' | 'SHA512';
  digits?: 6 | 8;
  period?: 30 | 60;
  type?: 'totp' | 'hotp';
  counter?: number;
  onCounterIncrement?: (newCounter: number) => void;
}

interface UseTOTPResult extends TOTPState {
  refresh: () => void;
  incrementCounter: () => void;
  error: string | null;
}

export function useTOTP({
  secret,
  algorithm = 'SHA1',
  digits = 6,
  period = 30,
  type = 'totp',
  counter = 0,
  onCounterIncrement,
}: UseTOTPOptions): UseTOTPResult {
  const [state, setState] = useState<TOTPState>({
    token: '',
    nextToken: '',
    timeRemaining: 0,
    progress: 1,
    isExpiring: false,
  });
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const computeState = useCallback(() => {
    try {
      if (type === 'hotp') {
        const token = generateHOTP({ secret, algorithm, digits, counter });
        setError(null);
        setState({ token, nextToken: '', timeRemaining: 0, progress: 1, isExpiring: false });
      } else {
        const token = generateTOTP({ secret, algorithm, digits, period });
        const nextToken = generateTOTP({ secret, algorithm, digits, period }, Date.now() + period * 1000);
        const { timeRemaining, progress, isExpiring } = computeTOTPState(period);
        setError(null);
        setState({ token, nextToken, timeRemaining, progress, isExpiring });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate token.');
      setState({ token: '------', nextToken: '------', timeRemaining: 0, progress: 0, isExpiring: false });
    }
  }, [secret, algorithm, digits, period, type, counter]);

  const refresh = useCallback(() => computeState(), [computeState]);

  const incrementCounter = useCallback(() => {
    const next = counter + 1;
    onCounterIncrement?.(next);
  }, [counter, onCounterIncrement]);

  useEffect(() => {
    computeState();
    if (type === 'totp') {
      intervalRef.current = setInterval(computeState, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [computeState, type]);

  return { ...state, refresh, incrementCounter, error };
}
