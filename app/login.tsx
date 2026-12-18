import React, { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Image, ScrollView, StyleSheet, Text } from 'react-native';
import { LinkButton, PageFrame, PageHeader, PrimaryButton, Surface, TextField } from '../components/GradeUI';
import { useGradeStore } from '../store/useGradeStore';

export default function LoginScreen() {
  const { notice } = useLocalSearchParams<{ notice?: string }>();
  return <LoginForm key={notice ?? 'login'} notice={notice} />;
}

function LoginForm({ notice }: { notice?: string }) {
  const [teacherId, setTeacherId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [feedback, setFeedback] = useState('');
  const loginTeacher = useGradeStore((state) => state.loginTeacher);
  const hasHydrated = useGradeStore((state) => state.hasHydrated);
  const cloudConnecting = useGradeStore((state) => state.cloudConnecting);
  const cloudSyncError = useGradeStore((state) => state.cloudSyncError);

  const login = async () => {
    const id = teacherId.trim();
    if (!hasHydrated) return;
    if (!id || !password) {
      setFeedback('Enter both your Teacher ID and Password.');
      Alert.alert('Required information', 'Enter both your Teacher ID and Password.');
      return;
    }

    const result = await loginTeacher(id, password);
    if (result === 'not-found') {
      setNotFound(true);
      setFeedback('Teacher ID not found');
      Alert.alert('Teacher ID not found');
      return;
    }
    if (result === 'incorrect-password') {
      setNotFound(false);
      setFeedback('Incorrect password. Please try again.');
      Alert.alert('Incorrect password. Please try again.');
      return;
    }
    if (result === 'error') {
      setNotFound(false);
      setFeedback(cloudSyncError ?? 'Could not reach the cloud service. It may be waking up; please try again.');
      return;
    }

    setNotFound(false);
    setFeedback('');
    router.replace('/dashboard');
  };

  return (
    <PageFrame variant="auth">
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Surface>
          <Image
            accessibilityLabel="GradeScope logo"
            source={require('../assets/gradescope-logo.png')}
            resizeMode="contain"
            style={styles.logo}
          />
          <PageHeader title="Teacher Login" subtitle="Enter your Teacher ID and Password to continue." centered />
          <TextField
            label="Teacher ID"
            value={teacherId}
            onChangeText={(value) => {
              setTeacherId(value);
              setNotFound(false);
              setFeedback('');
            }}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Your teacher ID"
          />
          <TextField
            label="Password"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setNotFound(false);
              setFeedback('');
            }}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry={!showPassword}
            placeholder="Your password"
            returnKeyType="go"
            onSubmitEditing={login}
          />
          <LinkButton
            title={showPassword ? 'Hide password' : 'Show password'}
            onPress={() => setShowPassword((visible) => !visible)}
          />
          <PrimaryButton
            title={
              cloudConnecting
                ? 'Connecting to cloud server (waking up, please wait)...'
                : !hasHydrated
                  ? 'Loading records...'
                  : 'Login'
            }
            onPress={login}
            disabled={!hasHydrated || cloudConnecting}
            glowColor="#10B981"
            tooltip="Login to GradeScope"
          />
          {notice ? <Text style={styles.successMessage} accessibilityLiveRegion="polite">{notice}</Text> : null}
          {feedback ? <Text style={styles.message} accessibilityLiveRegion="polite">{feedback}</Text> : null}
          {notFound ? (
            <Text style={styles.message}>
              Create a new Teacher ID to get started.
            </Text>
          ) : null}
          <PrimaryButton
            title="Create New Teacher ID"
            onPress={() => router.push({
              pathname: '/profile-setup',
              params: notFound ? { id: teacherId.trim() } : {},
            })}
            secondary={!notFound}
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
    paddingVertical: 24,
    width: '100%',
  },
  logo: {
    alignSelf: 'center',
    height: 76,
    marginBottom: 8,
    width: 76,
  },
  message: {
    color: '#B91C1C',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
  },
  successMessage: {
    color: '#047857',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
  },
});
