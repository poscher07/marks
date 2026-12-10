import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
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
  const addTeacher = useGradeStore((state) => state.addTeacher);
  const setLegacyTeacherPassword = useGradeStore((state) => state.setLegacyTeacherPassword);

  const saveAccount = () => {
    const accountId = (legacyTeacher?.id ?? teacherId).trim();
    const accountPassword = password;
    const teacherName = name.trim();
    if (!accountId || !accountPassword || !teacherName) {
      setFeedback('Enter a Teacher ID, Password, and Teacher Name.');
      Alert.alert('Required information', 'Enter a Teacher ID, Password, and Teacher Name.');
      return;
    }

    if (legacyId) {
      if (!legacyTeacher || !setLegacyTeacherPassword(accountId, accountPassword, teacherName)) {
        setFeedback('This saved profile is unavailable. Return to login and try again.');
        Alert.alert('Profile unavailable', 'Return to login and try again.');
        router.replace('/login');
        return;
      }
      const notice = 'Password set successfully. Please log in with your Teacher ID and Password.';
      Alert.alert(
        'Password set',
        notice,
      );
      router.replace({ pathname: '/login', params: { notice } });
      return;
    }

    if (!addTeacher(accountId, accountPassword, teacherName)) {
      setFeedback('Teacher ID already taken. Choose a different Teacher ID.');
      Alert.alert('Teacher ID already taken', 'Choose a different Teacher ID.');
      return;
    }
    const notice = 'New Teacher ID created successfully. Please log in with your Teacher ID and Password.';
    Alert.alert(
      'Account created',
      notice,
    );
    router.replace({ pathname: '/login', params: { notice } });
  };

  return (
    <PageFrame>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
        keyboardShouldPersistTaps="handled"
      >
        <PageHeader
          title={legacyTeacher ? 'Set your password' : 'Create New Teacher ID'}
          subtitle={legacyTeacher ? 'Keep using your saved student records.' : 'Register a teacher account.'}
        />
        <Surface>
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
            title={legacyTeacher ? 'Save Password' : 'Create Account'}
            onPress={saveAccount}
          />
        </Surface>
      </ScrollView>
    </PageFrame>
  );
}

const styles = StyleSheet.create({
  feedback: {
    color: '#a43b3b',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
});
