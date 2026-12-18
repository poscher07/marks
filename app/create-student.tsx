import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { BottomTabs } from '../components/BottomTabs';
import { PageFrame, PageHeader, PrimaryButton, Surface, TextField } from '../components/GradeUI';
import { resizeSubjects, SubjectsEditor } from '../components/SubjectsEditor';
import { Subject } from '../types/grade';
import { useGradeStore } from '../store/useGradeStore';

const duplicateRollMessage =
  'Student with this roll number already exist you can update this student report but you cant store 2 student details in same roll number';

function validSubjects(subjects: Subject[]): boolean {
  return subjects.every((subject) =>
    subject.name.trim().length > 0
    && Number.isFinite(subject.conductedMarks)
    && subject.conductedMarks > 0
    && Number.isFinite(subject.obtainedMarks)
    && subject.obtainedMarks >= 0
    && subject.obtainedMarks <= subject.conductedMarks,
  );
}

export default function CreateStudentScreen() {
  const teacher = useGradeStore((state) =>
    state.teacherAccounts.find((account) => account.id === state.currentTeacherId),
  );
  const addStudent = useGradeStore((state) => state.addStudent);
  const cloudConnecting = useGradeStore((state) => state.cloudConnecting);
  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [testNumber, setTestNumber] = useState('1');
  const [subjectCount, setSubjectCount] = useState('3');
  const [subjects, setSubjects] = useState<Subject[]>(resizeSubjects([], 3));

  const changeCount = (value: string) => {
    if (!/^\d*$/.test(value)) return;
    setSubjectCount(value);
    const count = Number(value);
    if (count > 0 && count <= 50) setSubjects((current) => resizeSubjects(current, count));
  };

  const save = async () => {
    const cleanRoll = rollNumber.trim();
    if (!name.trim() || !cleanRoll || !testNumber.trim()) {
      Alert.alert('Required information', 'Enter the student name, roll number, and test number.');
      return;
    }
    if (!teacher) {
      Alert.alert('Session expired', 'Sign in again to create a student record.');
      router.replace('/login');
      return;
    }
    if (teacher?.students.some((student) => student.rollNumber === cleanRoll)) {
      Alert.alert('Duplicate roll number', duplicateRollMessage);
      return;
    }
    if (Number(subjectCount) !== subjects.length || !validSubjects(subjects)) {
      Alert.alert('Invalid subjects', 'Enter a valid subject count and marks for every subject.');
      return;
    }
    const added = await addStudent({
      name: name.trim(),
      rollNumber: cleanRoll,
      tests: [{ testNumber: testNumber.trim(), subjects }],
    });
    if (!added) {
      Alert.alert('Duplicate roll number', duplicateRollMessage);
      return;
    }
    // Reset form fields immediately
    setName('');
    setRollNumber('');
    setTestNumber('1');
    setSubjectCount('3');
    setSubjects(resizeSubjects([], 3));
    // Navigate back to home/dashboard with a success notice after cloud confirms
    router.replace({ pathname: '/dashboard', params: { notice: 'Student added successfully' } });
  };

  return (
    <PageFrame>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <PageHeader title="Create student record" subtitle="Names may repeat; roll numbers must be unique." />
        <Surface>
          <TextField label="Student name" value={name} onChangeText={setName} placeholder="Full name" />
          <TextField
            label="Roll number"
            value={rollNumber}
            onChangeText={setRollNumber}
            placeholder="Unique roll number"
            autoCapitalize="none"
          />
          <Text style={styles.sectionTitle}>First test</Text>
          <TextField
            label="Test number"
            value={testNumber}
            onChangeText={setTestNumber}
            keyboardType="number-pad"
          />
          <TextField
            label="Number of subjects"
            value={subjectCount}
            onChangeText={changeCount}
            keyboardType="number-pad"
          />
          <SubjectsEditor subjects={subjects} onChange={setSubjects} />
          <PrimaryButton
            title={
              cloudConnecting
                ? 'Connecting to cloud server (waking up, please wait)...'
                : 'Save student record'
            }
            onPress={save}
            disabled={cloudConnecting}
          />
        </Surface>
      </ScrollView>
      <BottomTabs />
    </PageFrame>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 18,
  },
  sectionTitle: {
    color: '#172033',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    marginTop: 8,
  },
});
