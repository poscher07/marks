import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Subject } from '../types/grade';
import { TextField } from './GradeUI';

export function resizeSubjects(subjects: Subject[], count: number): Subject[] {
  const safeCount = Math.max(1, Math.min(50, count));
  return Array.from({ length: safeCount }, (_, index) => subjects[index] ?? {
    name: '',
    conductedMarks: 100,
    obtainedMarks: 0,
  });
}

export function SubjectsEditor({
  subjects,
  onChange,
}: {
  subjects: Subject[];
  onChange: (subjects: Subject[]) => void;
}) {
  const update = (index: number, patch: Partial<Subject>) => {
    onChange(subjects.map((subject, subjectIndex) =>
      subjectIndex === index ? { ...subject, ...patch } : subject,
    ));
  };

  return (
    <View>
      {subjects.map((subject, index) => (
        <View key={index} style={styles.row}>
          <Text style={styles.rowTitle}>Subject {index + 1}</Text>
          <TextField
            label="Subject name"
            value={subject.name}
            onChangeText={(name) => update(index, { name })}
            placeholder="e.g. Mathematics"
          />
          <View style={styles.marksRow}>
            <TextField
              label="Conducted marks"
              value={String(subject.conductedMarks)}
              onChangeText={(value) => update(index, { conductedMarks: Number(value) })}
              keyboardType="decimal-pad"
              style={styles.marksInput}
            />
            <TextField
              label="Obtained marks"
              value={String(subject.obtainedMarks)}
              onChangeText={(value) => update(index, { obtainedMarks: Number(value) })}
              keyboardType="decimal-pad"
              style={styles.marksInput}
            />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    borderBottomColor: '#e2e8f0',
    borderBottomWidth: 1,
    marginBottom: 14,
    paddingBottom: 10,
  },
  rowTitle: {
    color: '#3157d5',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  marksRow: {
    flexDirection: 'row',
    gap: 10,
  },
  marksInput: {
    flex: 1,
    minWidth: 0,
  },
});
