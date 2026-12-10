import React from 'react';
import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text } from 'react-native';
import { PageFrame, PageHeader, PrimaryButton, Surface } from '../components/GradeUI';
import { useGradeStore } from '../store/useGradeStore';

export default function WelcomeScreen() {
  const setSelectedPlatform = useGradeStore((state) => state.setSelectedPlatform);

  const selectPlatform = (platform: 'android' | 'windows') => {
    setSelectedPlatform(platform);
    router.push('/login');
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
});
