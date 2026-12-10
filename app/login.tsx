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
  const [legacyPasswordRequired, setLegacyPasswordRequired] = useState(false);
  const [feedback, setFeedback] = useState('');
  const loginTeacher = useGradeStore((state) => state.loginTeacher);
  const hasHydrated = useGradeStore((state) => state.hasHydrated);

  const login = () => {
    const id = teacherId.trim();
    if (!hasHydrated) return;
    if (!id || !password) {
      setFeedback('Enter both your Teacher ID and Password.');
      Alert.alert('Required information', 'Enter both your Teacher ID and Password.');
      return;
    }

    const result = loginTeacher(id, password);
    if (result === 'not-found') {
      setNotFound(true);
      setLegacyPasswordRequired(false);
      setFeedback('Teacher ID not found');
      Alert.alert('Teacher ID not found');
      return;
    }
    if (result === 'incorrect-password') {
      setNotFound(false);
      setLegacyPasswordRequired(false);
      setFeedback('Incorrect password. Please try again.');
      Alert.alert('Incorrect password. Please try again.');
      return;
    }
    if (result === 'password-not-set') {
      setNotFound(false);
      setLegacyPasswordRequired(true);
      setFeedback('');
      return;
    }

    setNotFound(false);
    setLegacyPasswordRequired(false);
    setFeedback('');
    router.replace('/dashboard');
  };

  return (
    <PageFrame>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Image
          accessibilityLabel="GradeScope logo"
          source={require('../assets/gradescope-logo.png')}
          resizeMode="contain"
          style={styles.logo}
        />
        <PageHeader title="Teacher Login" subtitle="Enter your Teacher ID and Password to continue." />
        <Surface>
          <TextField
            label="Teacher ID"
            value={teacherId}
            onChangeText={(value) => {
              setTeacherId(value);
              setNotFound(false);
              setLegacyPasswordRequired(false);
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
              setLegacyPasswordRequired(false);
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
            title={hasHydrated ? 'Login' : 'Loading records...'}
            onPress={login}
            disabled={!hasHydrated}
          />
          {notice ? <Text style={styles.successMessage} accessibilityLiveRegion="polite">{notice}</Text> : null}
          {feedback ? <Text style={styles.message} accessibilityLiveRegion="polite">{feedback}</Text> : null}
          {notFound ? (
            <Text style={styles.message}>
              Create a new Teacher ID to get started.
            </Text>
          ) : null}
          {legacyPasswordRequired ? (
            <>
              <Text style={styles.message}>
                This saved profile needs a password before you can log in. Set one to keep using your existing records.
              </Text>
              <PrimaryButton
                title="Set Password for Existing Teacher ID"
                onPress={() => router.push({
                  pathname: '/profile-setup',
                  params: { legacyId: teacherId.trim() },
                })}
                secondary
              />
            </>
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
    paddingBottom: 24,
  },
  logo: {
    alignSelf: 'center',
    height: 96,
    marginBottom: 4,
    width: 96,
  },
  message: {
    color: '#a43b3b',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
  },
  successMessage: {
    color: '#237448',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
  },
});
