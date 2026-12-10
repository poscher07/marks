import React from 'react';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { PageFrame, PageHeader, PrimaryButton, Surface } from '../components/GradeUI';

export default function WelcomeScreen() {
  return (
    <PageFrame>
      <ScrollView contentContainerStyle={styles.content}>
        <PageHeader title="GradeScope" subtitle="Student progress, made clear." />
        <Surface>
          <Text style={styles.heading}>Choose your platform</Text>
          <Text style={styles.description}>
            Your records stay on this device and work offline.
          </Text>
          <PrimaryButton title="Continue on Android" onPress={() => router.push('/login')} />
          <PrimaryButton
            title="Continue on Windows"
            onPress={() => router.push('/login')}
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
