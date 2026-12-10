import React, { useState } from 'react';
import { Alert, ScrollView } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { PageFrame, PageHeader, PrimaryButton, Surface, TextField } from '../components/GradeUI';
import { useGradeStore } from '../store/useGradeStore';

export default function ProfileSetupScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [name, setName] = useState('');
  const addTeacher = useGradeStore((state) => state.addTeacher);

  const createProfile = () => {
    const teacherId = (id ?? '').trim();
    const teacherName = name.trim();
    if (!teacherId || !teacherName) {
      Alert.alert('Required information', 'Enter a teacher ID and your name.');
      return;
    }
    if (!addTeacher(teacherId, teacherName)) {
      Alert.alert('ID already registered', 'Sign in with this teacher ID instead.');
      router.replace('/login');
      return;
    }
    router.replace('/dashboard');
  };

  return (
    <PageFrame>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}>
        <PageHeader title="Set up your profile" subtitle={`Teacher ID: ${id ?? ''}`} />
        <Surface>
          <TextField
            label="Teacher name"
            value={name}
            onChangeText={setName}
            autoCapitalize="words"
            placeholder="Your name"
          />
          <PrimaryButton title="Create profile" onPress={createProfile} />
        </Surface>
      </ScrollView>
    </PageFrame>
  );
}
