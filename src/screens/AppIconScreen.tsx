import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, ActivityIndicator, Image,
} from 'react-native';
import { Dialog } from '../components/Dialog';
import Svg, { Rect, Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { changeIcon } from 'react-native-change-icon';
import { usePremium } from '../contexts/PremiumContext';
import { useTheme } from '../contexts/ThemeContext';
import { loadSettings, saveSettings } from '../utils/storage';
import { RootStackParamList } from '../types';
import { Typography, Spacing, BorderRadius } from '../theme';

type AppIconNavProp = StackNavigationProp<RootStackParamList, 'AppIcon'>;

export interface IconTheme {
  id: string;
  name: string;
  premium: boolean;
  preview: ReturnType<typeof require>;
}

export const ICON_THEMES: IconTheme[] = [
  { id: 'Default',   name: 'Default',    premium: false, preview: require('../../assets/icon.png') },
  { id: 'Neon',      name: 'Neon',       premium: true,  preview: require('../../assets/icons/ic_launcher_neon_96.png') },
  { id: 'Circuit',   name: 'Circuit',    premium: true,  preview: require('../../assets/icons/ic_launcher_circuit_96.png') },
  { id: 'Aurora',    name: 'Aurora',     premium: true,  preview: require('../../assets/icons/ic_launcher_aurora_96.png') },
  { id: 'Ember',     name: 'Ember',      premium: true,  preview: require('../../assets/icons/ic_launcher_ember_96.png') },
  { id: 'Cosmos',    name: 'Cosmos',     premium: true,  preview: require('../../assets/icons/ic_launcher_cosmos_96.png') },
  { id: 'Storm',     name: 'Storm',      premium: true,  preview: require('../../assets/icons/ic_launcher_storm_96.png') },
  { id: 'Vaporwave', name: 'Vaporwave',  premium: true,  preview: require('../../assets/icons/ic_launcher_vaporwave_96.png') },
  { id: 'Midnight',  name: 'Midnight',   premium: true,  preview: require('../../assets/icons/ic_launcher_midnight_96.png') },
  { id: 'Glitch',    name: 'Glitch',     premium: true,  preview: require('../../assets/icons/ic_launcher_glitch_96.png') },
  { id: 'Sakura',    name: 'Sakura',     premium: true,  preview: require('../../assets/icons/ic_launcher_sakura_96.png') },
  { id: 'Snow',      name: 'Snow',       premium: true,  preview: require('../../assets/icons/ic_launcher_snow_96.png') },
  { id: 'Sky',       name: 'Sky',        premium: true,  preview: require('../../assets/icons/ic_launcher_sky_96.png') },
  { id: 'Marble',    name: 'Marble',     premium: true,  preview: require('../../assets/icons/ic_launcher_marble_96.png') },
  { id: 'Void',      name: 'Void',       premium: true,  preview: require('../../assets/icons/ic_launcher_void_96.png') },
  { id: 'BloodMoon', name: 'Blood Moon', premium: true,  preview: require('../../assets/icons/ic_launcher_bloodmoon_96.png') },
  { id: 'DeepSea',   name: 'Deep Sea',   premium: true,  preview: require('../../assets/icons/ic_launcher_deepsea_96.png') },
  { id: 'Jungle',    name: 'Jungle',     premium: true,  preview: require('../../assets/icons/ic_launcher_jungle_96.png') },
  { id: 'Gold',      name: 'Gold',       premium: true,  preview: require('../../assets/icons/ic_launcher_gold_96.png') },
  { id: 'Sunset',    name: 'Sunset',     premium: true,  preview: require('../../assets/icons/ic_launcher_sunset_96.png') },
  { id: 'Matrix',    name: 'Matrix',     premium: true,  preview: require('../../assets/icons/ic_launcher_matrix_96.png') },
];

const LockIcon: React.FC<{ size?: number; color?: string }> = ({ size = 14, color = '#fff' }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="3" y="11" width="18" height="11" rx="2" stroke={color} strokeWidth="2" />
    <Path d="M7 11V7a5 5 0 0 1 10 0v4" stroke={color} strokeWidth="2" strokeLinecap="round" />
  </Svg>
);

export const AppIconScreen: React.FC = () => {
  const navigation = useNavigation<AppIconNavProp>();
  const { colors } = useTheme();
  const { isPremium } = usePremium();
  const [activeIcon, setActiveIcon] = useState('Default');
  const [changing, setChanging] = useState<string | null>(null);
  const [pendingTheme, setPendingTheme] = useState<typeof ICON_THEMES[0] | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    loadSettings().then((s) => {
      if (s.appIcon) setActiveIcon(s.appIcon);
    });
  }, []);

  const handleSelect = (theme: IconTheme) => {
    if (theme.premium && !isPremium) { navigation.navigate('Premium'); return; }
    if (theme.id === activeIcon) return;
    setPendingTheme(theme);
  };

  const confirmChange = async () => {
    if (!pendingTheme) return;
    setChanging(pendingTheme.id);
    setPendingTheme(null);
    try {
      await changeIcon(pendingTheme.id === 'Default' ? null : pendingTheme.id);
      const s = await loadSettings();
      await saveSettings({ ...s, appIcon: pendingTheme.id });
      setActiveIcon(pendingTheme.id);
    } catch (e: any) {
      setErrorMsg(e?.message ?? 'Could not change icon.');
    } finally {
      setChanging(null);
    }
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['bottom']}>
      <Dialog
        visible={!!pendingTheme}
        title="Change App Icon"
        message={`Switch to the ${pendingTheme?.name} icon? The app will briefly close to apply the change.`}
        onDismiss={() => setPendingTheme(null)}
        buttons={[
          { text: 'Cancel', style: 'cancel' },
          { text: 'Change', onPress: confirmChange },
        ]}
      />
      <Dialog
        visible={!!errorMsg}
        title="Failed"
        message={errorMsg ?? ''}
        onDismiss={() => setErrorMsg(null)}
        buttons={[{ text: 'OK' }]}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.sectionNote, { color: colors.textMuted }]}>
          Choose an icon for Viri on your home screen.
          {!isPremium ? ' Unlock Premium to access all themes.' : ''}
        </Text>

        <View style={styles.grid}>
          {ICON_THEMES.map((theme) => {
            const isActive = theme.id === activeIcon;
            const isLocked = theme.premium && !isPremium;
            const isChanging = changing === theme.id;

            return (
              <TouchableOpacity
                key={theme.id}
                style={[
                  styles.iconCell,
                  { backgroundColor: colors.surfaceElevated, borderColor: isActive ? colors.text : colors.border },
                  isActive && styles.iconCellActive,
                ]}
                onPress={() => handleSelect(theme)}
                activeOpacity={0.7}
              >
                <View style={styles.previewWrapper}>
                  <Image source={theme.preview} style={styles.previewImage} resizeMode="cover" />
                  {isChanging && (
                    <View style={styles.changingOverlay}>
                      <ActivityIndicator color="#fff" size="small" />
                    </View>
                  )}
                  {isLocked && !isChanging && (
                    <View style={styles.lockBadge}>
                      <LockIcon size={12} color="#fff" />
                    </View>
                  )}
                  {isActive && (
                    <View style={[styles.activeBadge, { backgroundColor: colors.text }]}>
                      <Svg width={10} height={10} viewBox="0 0 24 24">
                        <Path d="M20 6 9 17l-5-5" stroke={colors.background} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      </Svg>
                    </View>
                  )}
                </View>
                <Text style={[styles.iconName, { color: isLocked ? colors.textMuted : colors.text }]}>
                  {theme.name}
                </Text>
                {isLocked && (
                  <Text style={[styles.premiumTag, { color: '#FFD54F' }]}>Premium</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {!isPremium && (
          <TouchableOpacity
            style={styles.upgradeBtn}
            onPress={() => navigation.navigate('Premium')}
            activeOpacity={0.85}
          >
            <Text style={styles.upgradeBtnText}>Unlock All Icons  ·  Upgrade to Premium</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.lg, paddingBottom: Spacing.huge },
  sectionNote: {
    fontSize: Typography.fontSizeXs,
    marginBottom: Spacing.xl,
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  iconCell: {
    width: '31%',
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  iconCellActive: {
    borderWidth: 2,
  },
  previewWrapper: {
    position: 'relative',
    width: 72,
    height: 72,
  },
  previewImage: {
    width: 72,
    height: 72,
    borderRadius: 16,
  },
  changingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockBadge: {
    position: 'absolute',
    bottom: 4, right: 4,
    width: 22, height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBadge: {
    position: 'absolute',
    top: 4, right: 4,
    width: 18, height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconName: {
    fontSize: Typography.fontSizeXs,
    fontWeight: '500',
    marginTop: Spacing.xs,
  },
  premiumTag: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  upgradeBtn: {
    marginTop: Spacing.xl,
    backgroundColor: '#FFD54F',
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.lg,
    alignItems: 'center',
  },
  upgradeBtnText: {
    fontSize: Typography.fontSizeSm,
    fontWeight: '700',
    color: '#000',
  },
});
