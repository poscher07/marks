import React, { useCallback, useEffect } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BottomTabs } from '../components/BottomTabs';
import { PageFrame, PageHeader, Surface } from '../components/GradeUI';
import { SpringMotionView } from '../components/SpringMotionView';
import { useGradeStore } from '../store/useGradeStore';
import { getGreeting } from '../utils/grades';

const actions = [
  { title: 'Create New Student Record', detail: 'Add a student and their first test.', route: '/create-student' },
  { title: 'Update Existing Student Record', detail: 'Update marks or record another test.', route: '/update-student' },
  { title: 'Student List', detail: 'Browse reports sorted by roll number.', route: '/student-list' },
] as const;

export default function DashboardScreen() {
  const teacher = useGradeStore((state) =>
    state.teacherAccounts.find((account) => account.id === state.currentTeacherId),
  );
  const hasHydrated = useGradeStore((state) => state.hasHydrated);
  const currentTeacherId = useGradeStore((state) => state.currentTeacherId);
  const refreshTeacherStudents = useGradeStore((state) => state.refreshTeacherStudents);
  const setCurrentTeacher = useGradeStore((state) => state.setCurrentTeacher);
  const { notice } = useLocalSearchParams<{ notice?: string }>();

  useFocusEffect(
    useCallback(() => {
      if (currentTeacherId) void refreshTeacherStudents(currentTeacherId);
    }, [currentTeacherId, refreshTeacherStudents]),
  );

  useEffect(() => {
    if (hasHydrated && !teacher) router.replace('/login');
  }, [hasHydrated, teacher]);

  return (
    <PageFrame>
      <View style={styles.container}>
        <ScrollView contentContainerStyle={styles.content}>
          <PageHeader
            title={`${getGreeting()}, ${teacher?.name ?? 'Teacher'}`}
            subtitle="Your classroom overview"
          />
          <Surface>
            <Text style={styles.count}>{teacher?.students.length ?? 0}</Text>
            <Text style={styles.caption}>student records</Text>
          </Surface>
          {notice ? (
            <Surface style={styles.successBanner}>
              <Text style={styles.successText}>{notice}</Text>
            </Surface>
          ) : null}
          {actions.map((action) => (
            <SpringMotionView
              key={action.route}
              onPress={() => router.push(action.route)}
              style={styles.action}
              glow
              animateOnMount={false}
              animateOnFocus
            >
              <Text style={styles.actionTitle}>{action.title}</Text>
              <Text style={styles.actionDetail}>{action.detail}</Text>
            </SpringMotionView>
          ))}
          <SpringMotionView
            onPress={() => {
              setCurrentTeacher(null);
              router.replace('/login');
            }}
            style={styles.signOut}
            animateOnMount={false}
          >
            <Text style={styles.signOutText}>Switch teacher</Text>
          </SpringMotionView>
          <SpringMotionView
            onPress={() => {
              setCurrentTeacher(null);
              router.replace('/login');
            }}
            style={[styles.signOut, styles.logout]}
            animateOnMount={false}
          >
            <Text style={[styles.signOutText, styles.logoutText]}>Logout</Text>
          </SpringMotionView>
        </ScrollView>
        <BottomTabs />
      </View>
    </PageFrame>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: 20,
  },
  count: {
    color: '#3157d5',
    fontSize: 32,
    fontWeight: '700',
  },
  caption: {
    color: '#64748b',
    fontSize: 14,
    marginTop: 2,
  },
  action: {
    backgroundColor: '#ffffff',
    borderColor: '#D5CBB8',
    borderRadius: 15,
    borderWidth: 1,
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 16,
  },
  actionTitle: {
    color: '#172033',
    fontSize: 16,
    fontWeight: '700',
  },
  actionDetail: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 5,
  },
  signOut: {
    alignItems: 'center',
    padding: 14,
  },
  signOutText: {
    color: '#273A37',
    fontSize: 14,
    fontWeight: '600',
  },
  logout: {
    marginTop: 4,
  },
  logoutText: {
    color: '#a43b3b',
    fontSize: 14,
    fontWeight: '600',
  },
  successBanner: {
    backgroundColor: '#e7f4ea',
    borderColor: '#2e7d4c',
    borderRadius: 10,
    borderWidth: 1,
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 12,
    alignItems: 'center',
  },
  successText: {
    color: '#2e7d4c',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
