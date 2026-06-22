import { useState, useEffect, useCallback } from 'react';
import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';

export type BiometricType = 'fingerprint' | 'faceId' | 'iris' | 'none';

interface UseBiometricResult {
  isAvailable: boolean;
  isEnrolled: boolean;
  biometricType: BiometricType;
  isAuthenticating: boolean;
  authenticate: (reason?: string) => Promise<boolean>;
  error: string | null;
}

function resolveBiometricType(
  types: LocalAuthentication.AuthenticationType[],
): BiometricType {
  const hasFingerprint = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
  const hasFace = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
  const hasIris = types.includes(LocalAuthentication.AuthenticationType.IRIS);

  // On Android, face recognition is often weak biometric and won't work with
  // BiometricPrompt's strong-biometric requirement — prefer fingerprint.
  if (Platform.OS === 'android') {
    if (hasFingerprint) return 'fingerprint';
    if (hasFace) return 'faceId';
    if (hasIris) return 'iris';
    return 'none';
  }

  // On iOS, Face ID is always strong — prefer it.
  if (hasFace) return 'faceId';
  if (hasFingerprint) return 'fingerprint';
  if (hasIris) return 'iris';
  return 'none';
}

export function useBiometric(): UseBiometricResult {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [biometricType, setBiometricType] = useState<BiometricType>('none');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function checkCapabilities() {
      try {
        const hardware = await LocalAuthentication.hasHardwareAsync();
        if (!hardware) {
          setIsAvailable(false);
          return;
        }

        const enrolled = await LocalAuthentication.isEnrolledAsync();
        const types = await LocalAuthentication.supportedAuthenticationTypesAsync();

        setIsAvailable(true);
        setIsEnrolled(enrolled);
        setBiometricType(resolveBiometricType(types));
      } catch (err) {
        setIsAvailable(false);
        const message = err instanceof Error ? err.message : 'Biometric check failed.';
        setError(message);
      }
    }

    checkCapabilities();
  }, []);

  const authenticate = useCallback(
    async (reason = 'Verify your identity to access your accounts.'): Promise<boolean> => {
      if (!isAvailable || !isEnrolled) return false;

      setIsAuthenticating(true);
      setError(null);

      try {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: reason,
          cancelLabel: 'Use PIN',
          disableDeviceFallback: true,
          fallbackLabel: 'Use PIN',
        });

        if (!result.success) {
          if (result.error !== 'user_cancel' && result.error !== 'system_cancel') {
            setError('Authentication failed. Please try again or use your PIN.');
          }
          return false;
        }

        return true;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Authentication error.';
        setError(message);
        return false;
      } finally {
        setIsAuthenticating(false);
      }
    },
    [isAvailable, isEnrolled],
  );

  return { isAvailable, isEnrolled, biometricType, isAuthenticating, authenticate, error };
}
