import React, { useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { getServiceColor, getServiceInitials, getServiceLogoUrl } from '../utils/serviceIcons';

interface ServiceIconProps {
  issuer: string;
  size?: number;
  borderRadius?: number;
  colorOverride?: string;
}

export const ServiceIcon: React.FC<ServiceIconProps> = ({ issuer, size = 44, borderRadius, colorOverride }) => {
  const [logoFailed, setLogoFailed] = useState(false);
  const color = colorOverride ?? getServiceColor(issuer);
  const initials = getServiceInitials(issuer);
  const fontSize = size * 0.36;
  const radius = borderRadius ?? size * 0.24;
  const logoUrl = getServiceLogoUrl(issuer);

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: logoFailed ? color : 'transparent',
        },
      ]}
    >
      {!logoFailed ? (
        <Image
          source={{ uri: logoUrl }}
          style={{ width: size, height: size, borderRadius: radius }}
          resizeMode="contain"
          onError={() => setLogoFailed(true)}
        />
      ) : (
        <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
