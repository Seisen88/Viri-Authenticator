import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, BorderRadius } from '../theme';
import { AppLogo } from '../components/AppLogo';
import { OnboardShieldIcon, OnboardCameraIcon, OnboardBoltIcon } from '../components/Icons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const PAGES: { Icon: React.FC<{ size: number }>; title: string; description: string }[] = [
  {
    Icon: ({ size }) => <AppLogo size={size} />,
    title: 'Secure Your Accounts',
    description:
      'Add two-factor authentication to any account that supports it. Even if your password is stolen, your accounts stay protected.',
  },
  {
    Icon: ({ size }) => <OnboardCameraIcon size={size} />,
    title: 'Scan & Go',
    description:
      'Add accounts in seconds by scanning a QR code. Or enter the secret key manually — it works the same way.',
  },
  {
    Icon: ({ size }) => <OnboardBoltIcon size={size} />,
    title: 'Always Offline',
    description:
      'Your codes are generated on-device using cryptographic math. No internet required. No servers. Nothing leaves your phone.',
  },
  {
    Icon: ({ size }) => <OnboardShieldIcon size={size} />,
    title: 'Your Data, Locked Down',
    description:
      'Viri encrypts your secret keys using your phone\'s Secure Enclave. Protect access with biometrics or a PIN — your choice.',
  },
];

interface OnboardingScreenProps {
  onComplete: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const [currentPage, setCurrentPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const isLast = currentPage === PAGES.length - 1;

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    setCurrentPage(page);
  };

  const handleNext = () => {
    if (isLast) {
      onComplete();
      return;
    }
    scrollRef.current?.scrollTo({ x: (currentPage + 1) * SCREEN_WIDTH, animated: true });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <TouchableOpacity style={styles.skipBtn} onPress={onComplete}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        scrollEventThrottle={16}
      >
        {PAGES.map((page, i) => (
          <View key={i} style={styles.page}>
            <View style={styles.pageIcon}>
              <page.Icon size={100} />
            </View>
            <Text style={styles.pageTitle}>{page.title}</Text>
            <Text style={styles.pageDescription}>{page.description}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {PAGES.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === currentPage && styles.dotActive]}
            />
          ))}
        </View>

        <TouchableOpacity style={styles.nextBtn} onPress={handleNext}>
          <Text style={styles.nextBtnText}>
            {isLast ? 'Get Started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.black,
  },
  skipBtn: {
    alignSelf: 'flex-end',
    padding: Spacing.lg,
  },
  skipText: {
    fontSize: Typography.fontSizeMd,
    color: Colors.gray500,
  },
  page: {
    width: SCREEN_WIDTH,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxxl,
  },
  pageIcon: {
    marginBottom: Spacing.xxxl,
  },
  pageTitle: {
    fontSize: Typography.fontSize2xl,
    fontWeight: '700',
    color: Colors.white,
    textAlign: 'center',
    marginBottom: Spacing.lg,
    letterSpacing: -0.5,
  },
  pageDescription: {
    fontSize: Typography.fontSizeLg,
    color: Colors.gray400,
    textAlign: 'center',
    lineHeight: 26,
  },
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    alignItems: 'center',
    gap: Spacing.xl,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.gray700,
  },
  dotActive: {
    width: 20,
    backgroundColor: Colors.white,
  },
  nextBtn: {
    width: '100%',
    backgroundColor: Colors.white,
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  nextBtnText: {
    fontSize: Typography.fontSizeMd,
    fontWeight: '700',
    color: Colors.black,
  },
});
