import React, { useState } from 'react';
import { Alert, Image, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { PageFrame, PageHeader, PrimaryButton, Surface } from '../components/GradeUI';
import { useGradeStore } from '../store/useGradeStore';

const DEVICE_NOT_APPLICABLE = 'Device is not applicable';

export default function WelcomeScreen() {
  const setSelectedPlatform = useGradeStore((state) => state.setSelectedPlatform);
  const [platformError, setPlatformError] = useState<string | null>(null);

  function getUserAgent(): string {
    if (typeof navigator === 'undefined') return '';
    return navigator.userAgent ?? '';
  }

  /**
   * Strictly detects the actual device operating system.
   * Windows: Platform.OS === 'windows', or on web/desktop when the user agent
   * / navigator platform reports Windows and the device is not Android or iOS.
   */
  function isWindowsDevice(): boolean {
    if (Platform.OS === 'windows') return true;
    if (Platform.OS === 'web') {
      const ua = getUserAgent();
      const platform = typeof navigator !== 'undefined' ? (navigator as { platform?: string }).platform ?? '' : '';
      const isWindows = /Windows/.test(ua) || /Win32|Win64/.test(platform);
      const isAndroid = /Android/.test(ua);
      const isIOS = /iPad|iPhone|iPod/.test(ua);
      return isWindows && !isAndroid && !isIOS;
    }
    return false;
  }

  /**
   * Strictly detects the actual device operating system.
   * Android: Platform.OS === 'android', or an Android user agent when the
   * device is not Windows/desktop.
   */
  function isAndroidDevice(): boolean {
    if (Platform.OS === 'android') return true;
    if (Platform.OS === 'web') {
      const ua = getUserAgent();
      const isAndroid = /Android/.test(ua);
      const isWindows = /Windows/.test(ua);
      return isAndroid && !isWindows;
    }
    return false;
  }

  const selectPlatform = (chosen: 'android' | 'windows') => {
    setPlatformError(null);
    const deviceMatches = chosen === 'windows' ? isWindowsDevice() : isAndroidDevice();

    if (deviceMatches) {
      setSelectedPlatform(chosen);
      router.push('/login');
      return;
    }

    setPlatformError(DEVICE_NOT_APPLICABLE);
    Alert.alert(
      DEVICE_NOT_APPLICABLE,
      'Your current device does not match the selected platform.',
      [{ text: 'OK', style: 'default' }],
    );
  };

  return (
    <PageFrame variant="auth">
      <ScrollView contentContainerStyle={styles.content}>
        <Surface>
          <Image
            accessibilityLabel="GradeScope logo"
            source={require('../assets/gradescope-logo.png')}
            resizeMode="contain"
            style={styles.logo}
          />
          <PageHeader title="GradeScope" subtitle="Student progress, made clear." centered />
          <Text style={styles.heading}>Choose your platform</Text>
          <Text style={styles.description}>
            Your records stay on this device and work offline.
          </Text>
          <PrimaryButton
            title="Continue on Android"
            onPress={() => selectPlatform('android')}
            glowColor="#10B981"
          />
          <PrimaryButton
            title="Continue on Windows"
            onPress={() => selectPlatform('windows')}
            secondary
            glowColor="#3B82F6"
          />
          {platformError ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{platformError}</Text>
            </View>
          ) : null}
        </Surface>
      </ScrollView>
    </PageFrame>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 24,
    width: '100%',
  },
  logo: {
    alignSelf: 'center',
    height: 90,
    marginBottom: 8,
    width: 90,
  },
  heading: {
    color: '#1E293B',
    fontSize: 18,
    fontWeight: '700',
  },
  description: {
    color: '#475569',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 14,
  },
  errorBanner: {
    backgroundColor: '#E6EBF1',
    borderColor: '#EF4444',
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 12,
    padding: 12,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
