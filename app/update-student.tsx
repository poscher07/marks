import React, { useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PageFrame, PageHeader, PrimaryButton, Surface, TextField } from '../components/GradeUI';
import { NeumorphicButton } from '../components/NeumorphicButton';
import { resizeSubjects, SubjectsEditor } from '../components/SubjectsEditor';
import { Student, StudentTest, Subject } from '../types/grade';
import { useGradeStore } from '../store/useGradeStore';

const duplicateTestMessage = 'Test is already conducted you can update marks';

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

export default function UpdateStudentScreen() {
  const teacher = useGradeStore((state) =>
    state.teacherAccounts.find((account) => account.id === state.currentTeacherId),
  );
  const addTest = useGradeStore((state) => state.addTest);
  const updateTest = useGradeStore((state) => state.updateTest);
  const cloudConnecting = useGradeStore((state) => state.cloudConnecting);
  const [rollNumber, setRollNumber] = useState('');
  const [student, setStudent] = useState<Student | null>(null);
  const [testNumber, setTestNumber] = useState('');
  const [mode, setMode] = useState<'update' | 'add'>('update');
  const [subjectCount, setSubjectCount] = useState('1');
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const lookup = () => {
    const match = teacher?.students.find((entry) => entry.rollNumber === rollNumber.trim()) ?? null;
    setStudent(match);
    setTestNumber('');
    setSubjects([]);
    setMode('update');
    if (!match) Alert.alert('Student not found', 'Check the roll number and try again.');
  };

  const selectTest = (test: StudentTest) => {
    setMode('update');
    setTestNumber(test.testNumber);
    setSubjectCount(String(test.subjects.length));
    setSubjects(test.subjects.map((subject) => ({ ...subject })));
  };

  const beginNewTest = () => {
    setMode('add');
    setTestNumber('');
    setSubjectCount('1');
    setSubjects(resizeSubjects([], 1));
  };

  const changeCount = (value: string) => {
    if (!/^\d*$/.test(value)) return;
    setSubjectCount(value);
    const count = Number(value);
    if (count > 0 && count <= 50) setSubjects((current) => resizeSubjects(current, count));
  };

  const save = async () => {
    if (!student || !testNumber.trim()) {
      Alert.alert('Required information', 'Look up a student and enter a test number.');
      return;
    }
    if (mode === 'add' && student.tests.some((test) => test.testNumber === testNumber.trim())) {
      Alert.alert('Duplicate test number', duplicateTestMessage);
      return;
    }
    if (mode === 'add' && Number(subjectCount) !== subjects.length) {
      Alert.alert('Invalid subject count', 'Enter between 1 and 50 subjects.');
      return;
    }
    if (!validSubjects(subjects)) {
      Alert.alert('Invalid subject marks', 'Check subject names and ensure obtained marks do not exceed conducted marks.');
      return;
    }
    const test = { testNumber: testNumber.trim(), subjects };
    const saved = mode === 'add'
      ? await addTest(student.rollNumber, test)
      : await updateTest(student.rollNumber, test);
    if (!saved) {
      Alert.alert(
        mode === 'add' ? 'Duplicate test number' : 'Test not found',
        mode === 'add' ? duplicateTestMessage : 'Choose an existing test to update.',
      );
      return;
    }
    Alert.alert('Record updated', mode === 'add' ? 'The new test has been added.' : 'Marks have been updated.');
    setStudent((current) => current
      ? {
          ...current,
          tests: mode === 'add'
            ? [...current.tests, test]
            : current.tests.map((entry) => entry.testNumber === test.testNumber ? test : entry),
        }
      : current,
    );
    if (mode === 'add') beginNewTest();
  };

  return (
    <PageFrame>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <PageHeader title="Update student" subtitle="Look up by roll number to edit or add a test." />
          <Surface>
            <TextField
              label="Roll number"
              value={rollNumber}
              onChangeText={setRollNumber}
              autoCapitalize="none"
              placeholder="Student roll number"
            />
            <PrimaryButton title="Find student" onPress={lookup} glowColor="#3B82F6" />
          </Surface>
          {student ? (
            <>
              <Surface>
                <Text style={styles.studentName}>{student.name}</Text>
                <Text style={styles.rollLabel}>Roll number: {student.rollNumber}</Text>
                <Text style={styles.sectionTitle}>Choose a test to update</Text>
                <View style={styles.testList}>
                  {student.tests.map((test) => (
                    <NeumorphicButton
                      glowColor="#3B82F6"
                      key={test.testNumber}
                      onPress={() => selectTest(test)}
                      style={[styles.testChip, mode === 'update' && testNumber === test.testNumber && styles.selectedChip]}
                    >
                      <Text style={[styles.testChipText, mode === 'update' && testNumber === test.testNumber && styles.selectedText]}>
                        Test {test.testNumber}
                      </Text>
                    </NeumorphicButton>
                  ))}
                </View>
                <PrimaryButton title="Add a new test" onPress={beginNewTest} secondary glowColor="#3B82F6" />
              </Surface>
              <Surface>
                <Text style={styles.sectionTitle}>{mode === 'add' ? 'New test details' : 'Update marks'}</Text>
                <TextField
                  label="Test number"
                  value={testNumber}
                  onChangeText={setTestNumber}
                  keyboardType="number-pad"
                />
                {mode === 'add' ? (
                  <TextField
                    label="Number of subjects"
                    value={subjectCount}
                    onChangeText={changeCount}
                    keyboardType="number-pad"
                  />
                ) : null}
                <SubjectsEditor subjects={subjects} onChange={setSubjects} />
                <PrimaryButton
                  title={
                    cloudConnecting
                      ? 'Connecting to cloud server (waking up, please wait)...'
                      : mode === 'add'
                        ? 'Save new test'
                        : 'Save updated marks'
                  }
                  onPress={save}
                  disabled={cloudConnecting}
                  glowColor="#3B82F6"
                />
              </Surface>
            </>
          ) : null}
        </ScrollView>
      </View>
    </PageFrame>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 18,
  },
  studentName: {
    color: '#1E293B',
    fontSize: 19,
    fontWeight: '700',
  },
  rollLabel: {
    color: '#475569',
    marginTop: 4,
  },
  sectionTitle: {
    color: '#1E293B',
    fontSize: 15,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 10,
  },
  testList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  testChip: {
    backgroundColor: '#E6EBF1',
    borderColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: 9999,
    paddingHorizontal: 13,
    paddingVertical: 9,
    ...(Platform.OS === 'web'
      ? { boxShadow: '4px 4px 8px #C5CDD8, -4px -4px 8px #FFFFFF' }
      : {}),
  },
  selectedChip: {
    backgroundColor: '#E6EBF1',
    ...(Platform.OS === 'web'
      ? { boxShadow: 'inset 4px 4px 8px #C5CDD8, inset -4px -4px 8px #FFFFFF' }
      : {}),
  },
  testChipText: {
    color: '#1E293B',
    fontSize: 13,
    fontWeight: '600',
  },
  selectedText: {
    color: '#3B82F6',
  },
});
