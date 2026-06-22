import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { Colors, Typography } from '../theme';

interface TokenDisplayProps {
  token: string;
  isExpiring: boolean;
  fontSize?: number;
}

export const TokenDisplay: React.FC<TokenDisplayProps> = ({
  token,
  isExpiring,
  fontSize = Typography.fontSize4xl,
}) => {
  const color = isExpiring ? Colors.expiring : Colors.white;

  return (
    <Text
      style={[styles.token, { fontSize, color }]}
      accessibilityLabel={`Authentication code: ${token.split('').join(' ')}`}
      accessibilityRole="text"
    >
      {formatToken(token)}
    </Text>
  );
};

function formatToken(token: string): string {
  const clean = token.replace(/[^0-9-]/g, '');
  if (clean.length === 6) return `${clean.slice(0, 3)} ${clean.slice(3)}`;
  if (clean.length === 8) return `${clean.slice(0, 4)} ${clean.slice(4)}`;
  return clean;
}

const styles = StyleSheet.create({
  token: {
    fontWeight: '700',
    letterSpacing: 3,
  },
});
