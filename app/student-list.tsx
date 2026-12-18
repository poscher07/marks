import React, { useCallback } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useGradeStore } from '../store/useGradeStore';
import { router, useFocusEffect } from 'expo-router';
import { PageFrame, PageHeader } from '../components/GradeUI';
import { GeminiGlowBorder } from '../components/GeminiGlowBorder';
import { SpringMotionView } from '../components/SpringMotionView';

export default function StudentListScreen() {
  const currentTeacherId = useGradeStore((state) => state.currentTeacherId);
  const refreshTeacherStudents = useGradeStore((state) => state.refreshTeacherStudents);
  const teacher = useGradeStore((state) =>
    state.teacherAccounts.find((account) => account.id === state.currentTeacherId),
  );
  useFocusEffect(
    useCallback(() => {
      if (currentTeacherId) void refreshTeacherStudents(currentTeacherId);
    }, [currentTeacherId, refreshTeacherStudents]),
  );

  const sortedStudents = [...(teacher?.students ?? [])].sort((a, b) =>
    a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true }),
  );

  const viewStudentDetails = (rollNumber: string) => {
    router.push({ pathname: '/student/[rollNumber]', params: { rollNumber } });
  };

  return (
    <PageFrame>
      <View style={styles.container}>
        <PageHeader title="Student list" subtitle="Sorted by roll number" />
        {sortedStudents.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No students found. Create a new student record first.</Text>
          </View>
        ) : (
          <FlatList
            data={sortedStudents}
            renderItem={({ item }) => (
              <GeminiGlowBorder style={styles.rowFrame} contentStyle={styles.row}>
                <View style={styles.rowLeft}>
                  <Text style={styles.rollNumber}>{item.rollNumber}</Text>
                  <Text style={styles.studentName} numberOfLines={1}>{item.name}</Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={styles.testsTakenCount}>Tests: {item.tests.length}</Text>
                  <SpringMotionView
                    style={styles.detailsButton}
                    onPress={() => viewStudentDetails(item.rollNumber)}
                    glow
                    animateOnMount={false}
                  >
                    <Text style={styles.detailsText}>Details</Text>
                  </SpringMotionView>
                </View>
              </GeminiGlowBorder>
            )}
            keyExtractor={(item) => item.rollNumber}
            contentContainerStyle={styles.listContent}
          />
        )}
      </View>
    </PageFrame>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 16,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  rowFrame: {
    marginBottom: 8,
    minHeight: 68,
  },
  rowLeft: {
    flex: 1,
    minWidth: 0,
  },
  rollNumber: {
    color: '#2C3E3A',
    fontSize: 13,
    fontWeight: '700',
  },
  studentName: {
    color: '#2C3E3A',
    fontSize: 14,
    marginTop: 3,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  testsTakenCount: {
    color: '#64748b',
    fontSize: 12,
    marginRight: 8,
  },
  detailsButton: {
    alignItems: 'center',
    backgroundColor: '#2C3E3A',
    borderColor: '#E2E8F0',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 38,
    minWidth: 64,
  },
  detailsText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});