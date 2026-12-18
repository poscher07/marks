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
    <PageFrame>
      <ScrollView contentContainerStyle={styles.content}>
        <Image
          accessibilityLabel="GradeScope logo"
          source={require('../assets/gradescope-logo.png')}
          resizeMode="contain"
          style={styles.logo}
        />
        <PageHeader title="GradeScope" subtitle="Student progress, made clear." />
        <Surface>
          <Text style={styles.heading}>Choose your platform</Text>
          <Text style={styles.description}>
            Your records stay on this device and work offline.
          </Text>
          <PrimaryButton title="Continue on Android" onPress={() => selectPlatform('android')} />
          <PrimaryButton
            title="Continue on Windows"
            onPress={() => selectPlatform('windows')}
            secondary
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
    paddingBottom: 24,
  },
  logo: {
    alignSelf: 'center',
    height: 112,
    marginBottom: 4,
    width: 112,
  },
  heading: {
    color: '#172033',
    fontSize: 18,
    fontWeight: '700',
  },
  description: {
    color: '#64748b',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 14,
  },
  errorBanner: {
    backgroundColor: '#fff2ee',
    borderColor: '#ef9f97',
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 12,
    padding: 12,
  },
  errorText: {
    color: '#8a3026',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
});
