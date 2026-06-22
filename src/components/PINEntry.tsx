import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Typography, Spacing, BorderRadius } from '../theme';

const PIN_LENGTH = 6;

const PAD_KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', '⌫'],
];

interface PINEntryProps {
  onPINComplete: (pin: string) => void;
  onCancel?: () => void;
  title?: string;
  subtitle?: string;
  error?: string | null;
  isLoading?: boolean;
}

export const PINEntry: React.FC<PINEntryProps> = ({
  onPINComplete,
  onCancel,
  title = 'Enter PIN',
  subtitle,
  error,
  isLoading = false,
}) => {
  const [pin, setPin] = useState('');
  const [shaking, setShaking] = useState(false);

  useEffect(() => {
    if (error) {
      setShaking(true);
      const t = setTimeout(() => setShaking(false), 500);
      return () => clearTimeout(t);
    }
  }, [error]);

  const handleKey = useCallback(
    (key: string) => {
      if (isLoading) return;

      if (key === '⌫') {
        setPin((prev) => prev.slice(0, -1));
        return;
      }

      if (!key) return;

      const next = pin + key;
      setPin(next);

      if (next.length >= PIN_LENGTH) {
        onPINComplete(next);
        setPin('');
      }
    },
    [pin, isLoading, onPINComplete],
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

      <View style={[styles.dots, shaking && styles.dotsShaking]}>
        {Array.from({ length: PIN_LENGTH }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < pin.length && styles.dotFilled,
              error ? styles.dotError : null,
            ]}
          />
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.pad}>
        {PAD_KEYS.map((row, rowIdx) => (
          <View key={rowIdx} style={styles.row}>
            {row.map((key, colIdx) => (
              <TouchableOpacity
                key={colIdx}
                style={[
                  styles.key,
                  !key && styles.keyHidden,
                  key === '⌫' && styles.keyAction,
                ]}
                onPress={() => handleKey(key)}
                disabled={!key || isLoading}
                activeOpacity={0.6}
                accessibilityLabel={key === '⌫' ? 'Delete' : key || undefined}
                accessibilityRole="button"
              >
                <Text style={[styles.keyText, key === '⌫' && styles.keyActionText]}>
                  {key}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>

      {onCancel && (
        <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const KEY_SIZE = 72;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    width: '100%',
  },
  title: {
    fontSize: Typography.fontSizeXl,
    fontWeight: '600',
    color: Colors.white,
    marginBottom: Spacing.xs,
  },
  subtitle: {
    fontSize: Typography.fontSizeSm,
    color: Colors.gray500,
    marginBottom: Spacing.xl,
    textAlign: 'center',
  },
  dots: {
    flexDirection: 'row',
    marginVertical: Spacing.xl,
    gap: 14,
  },
  dotsShaking: {
    opacity: 0.5,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    borderColor: Colors.gray600,
  },
  dotFilled: {
    backgroundColor: Colors.white,
    borderColor: Colors.white,
  },
  dotError: {
    borderColor: Colors.expiring,
  },
  error: {
    fontSize: Typography.fontSizeSm,
    color: Colors.expiring,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  pad: {
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  key: {
    width: KEY_SIZE,
    height: KEY_SIZE,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.gray900,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  keyHidden: {
    opacity: 0,
  },
  keyAction: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  keyText: {
    fontSize: Typography.fontSize2xl,
    fontWeight: '500',
    color: Colors.white,
  },
  keyActionText: {
    fontSize: Typography.fontSizeXl,
    color: Colors.gray400,
  },
  cancelBtn: {
    marginTop: Spacing.xxxl,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
  },
  cancelText: {
    fontSize: Typography.fontSizeMd,
    color: Colors.gray500,
  },
});
