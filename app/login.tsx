import React, { useState } from 'react';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { PageFrame, PageHeader, PrimaryButton, Surface, TextField } from '../components/GradeUI';
import { useGradeStore } from '../store/useGradeStore';

export default function LoginScreen() {
  const [teacherId, setTeacherId] = useState('');
  const [notFound, setNotFound] = useState(false);
  const teacherAccounts = useGradeStore((state) => state.teacherAccounts);
  const setCurrentTeacher = useGradeStore((state) => state.setCurrentTeacher);
  const hasHydrated = useGradeStore((state) => state.hasHydrated);

  const continueLogin = () => {
    const id = teacherId.trim();
    if (!id) return;
    if (!hasHydrated) return;
    const teacher = teacherAccounts.find((account) => account.id.toLowerCase() === id.toLowerCase());
    if (!teacher) {
      setNotFound(true);
      return;
    }
    setCurrentTeacher(teacher.id);
    router.replace('/dashboard');
  };

  return (
    <PageFrame>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PageHeader title="Welcome back" subtitle="Enter your teacher ID to continue." />
        <Surface>
          <TextField
            label="Teacher ID"
            value={teacherId}
            onChangeText={(value) => {
              setTeacherId(value);
              setNotFound(false);
            }}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Your teacher ID"
            returnKeyType="go"
            onSubmitEditing={continueLogin}
          />
          <PrimaryButton
            title={hasHydrated ? 'Continue' : 'Loading records...'}
            onPress={continueLogin}
            disabled={!hasHydrated}
          />
          {notFound ? (
            <>
              <Text style={styles.notFound}>ID not found. Create your teacher profile to sign up.</Text>
              <PrimaryButton
                title="Sign Up"
                onPress={() => router.push({
                  pathname: '/profile-setup',
                  params: { id: teacherId.trim() },
                })}
                secondary
              />
            </>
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
  notFound: {
    color: '#a43b3b',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 14,
  },
});
