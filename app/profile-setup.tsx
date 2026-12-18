import React, { useState } from 'react';
import { Alert, Image, ScrollView, StyleSheet, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinkButton, PageFrame, PageHeader, PrimaryButton, Surface, TextField } from '../components/GradeUI';
import { useGradeStore } from '../store/useGradeStore';

export default function ProfileSetupScreen() {
  const { id, legacyId } = useLocalSearchParams<{ id?: string; legacyId?: string }>();
  const teacherAccounts = useGradeStore((state) => state.teacherAccounts);
  const legacyTeacher = teacherAccounts.find(
    (account) => account.id.toLowerCase() === (legacyId ?? '').toLowerCase() && !account.password,
  );
  const [teacherId, setTeacherId] = useState(id ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState(legacyTeacher?.name ?? '');
  const [feedback, setFeedback] = useState('');
  const registerTeacher = useGradeStore((state) => state.registerTeacher);
  const cloudConnecting = useGradeStore((state) => state.cloudConnecting);
  const cloudSyncError = useGradeStore((state) => state.cloudSyncError);

  const saveAccount = async () => {
    const accountId = (legacyTeacher?.id ?? teacherId).trim();
    const accountPassword = password;
    const teacherName = name.trim();
    if (!accountId || !accountPassword || !teacherName) {
      setFeedback('Enter a Teacher ID, Password, and Teacher Name.');
      Alert.alert('Required information', 'Enter a Teacher ID, Password, and Teacher Name.');
      return;
    }

    const result = await registerTeacher(accountId, accountPassword, teacherName);
    if (result === 'taken') {
      setFeedback('Teacher ID already taken. Choose a different Teacher ID.');
      Alert.alert('Teacher ID already taken', 'Choose a different Teacher ID.');
      return;
    }
    if (result === 'error') {
      setFeedback(cloudSyncError ?? 'Could not reach the cloud service. It may be waking up; please try again.');
      return;
    }

    const notice = 'New Teacher ID created successfully. Please log in with your Teacher ID and Password.';
    Alert.alert('Account created', notice);
    router.replace({ pathname: '/login', params: { notice } });
  };

  return (
    <PageFrame variant="auth">
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Surface>
          <Image
            accessibilityLabel="GradeScope logo"
            source={require('../assets/gradescope-logo.png')}
            resizeMode="contain"
            style={styles.logo}
          />
          <PageHeader
            title={legacyTeacher ? 'Set your password' : 'Create New Teacher ID'}
            subtitle={legacyTeacher ? 'Keep using your saved student records.' : 'Register a teacher account.'}
            centered
          />
          {legacyTeacher ? (
            <TextField label="Teacher ID" value={legacyTeacher.id} editable={false} />
          ) : (
            <TextField
              label="New Teacher ID"
              value={teacherId}
              onChangeText={(value) => {
                setTeacherId(value);
                setFeedback('');
              }}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="Choose a Teacher ID"
            />
          )}
          <TextField
            label="New Password"
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              setFeedback('');
            }}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry={!showPassword}
            placeholder="Choose a password"
          />
          <LinkButton
            title={showPassword ? 'Hide password' : 'Show password'}
            onPress={() => setShowPassword((visible) => !visible)}
          />
          <TextField
            label="Teacher Name"
            value={name}
            onChangeText={(value) => {
              setName(value);
              setFeedback('');
            }}
            autoCapitalize="words"
            placeholder="Your name"
          />
          {feedback ? <Text style={styles.feedback} accessibilityLiveRegion="polite">{feedback}</Text> : null}
          <PrimaryButton
            title={
              cloudConnecting
                ? 'Connecting to cloud server (waking up, please wait)...'
                : legacyTeacher
                  ? 'Save Password'
                  : 'Create Account'
            }
            onPress={saveAccount}
            disabled={cloudConnecting}
            glowColor="#10B981"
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
  feedback: {
    color: '#B91C1C',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
});
