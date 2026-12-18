import React, { useCallback, useEffect } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ChevronRight, LogOut, Pencil, UserPlus, UserRoundCog, UsersRound } from 'lucide-react-native';
import { PageFrame, PageHeader, Surface } from '../components/GradeUI';
import { GeminiGlowBorder } from '../components/GeminiGlowBorder';
import { SpringMotionView } from '../components/SpringMotionView';
import { useGradeStore } from '../store/useGradeStore';
import { getGreeting } from '../utils/grades';

const actions = [
  { title: 'Create New Student Record', detail: 'Add a student and their first test.', route: '/create-student', icon: UserPlus },
  { title: 'Update Existing Student Record', detail: 'Update marks or record another test.', route: '/update-student', icon: Pencil },
  { title: 'Student List', detail: 'Browse reports sorted by roll number.', route: '/student-list', icon: UsersRound },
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
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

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
            <GeminiGlowBorder style={styles.successBannerFrame} contentStyle={styles.successBanner}>
              <Text style={styles.successText}>{notice}</Text>
            </GeminiGlowBorder>
          ) : null}
          <View style={[styles.actionsGrid, isDesktop && styles.actionsGridDesktop]}>
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <SpringMotionView
                  accessibilityLabel={action.title}
                  key={action.route}
                  onPress={() => router.push(action.route)}
                  style={[styles.action, isDesktop && styles.actionDesktop]}
                  glow
                  animateOnMount={false}
                  hoverScale={1.05}
                >
                  <View style={styles.actionIcon}>
                    <Icon size={21} color="#2C3E3A" strokeWidth={2} />
                  </View>
                  <View style={styles.actionCopy}>
                    <Text style={styles.actionTitle}>{action.title}</Text>
                    <Text style={styles.actionDetail}>{action.detail}</Text>
                  </View>
                  <ChevronRight size={19} color="#64748B" />
                </SpringMotionView>
              );
            })}
          </View>
          {!isDesktop ? (
            <View style={styles.mobileAccountActions}>
              <SpringMotionView
                onPress={() => {
                  setCurrentTeacher(null);
                  router.replace('/login');
                }}
                style={styles.accountAction}
                animateOnMount={false}
              >
                <UserRoundCog size={17} color="#2C3E3A" />
                <Text style={styles.signOutText}>Switch teacher</Text>
              </SpringMotionView>
              <SpringMotionView
                onPress={() => {
                  setCurrentTeacher(null);
                  router.replace('/login');
                }}
                style={styles.accountAction}
                animateOnMount={false}
              >
                <LogOut size={17} color="#8A3026" />
                <Text style={styles.logoutText}>Logout</Text>
              </SpringMotionView>
            </View>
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
    paddingBottom: 28,
    paddingHorizontal: 20,
    paddingTop: 22,
  },
  count: {
    color: '#2C3E3A',
    fontSize: 32,
    fontWeight: '700',
  },
  caption: {
    color: '#64748B',
    fontSize: 14,
    marginTop: 2,
  },
  actionsGrid: {
    flexDirection: 'column',
    gap: 12,
    marginBottom: 12,
  },
  actionsGridDesktop: {
    flexDirection: 'row',
  },
  action: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 116,
    padding: 16,
  },
  actionDesktop: {
    flex: 1,
  },
  actionIcon: {
    alignItems: 'center',
    backgroundColor: '#F5F0E6',
    borderRadius: 15,
    height: 46,
    justifyContent: 'center',
    marginRight: 13,
    width: 46,
  },
  actionCopy: {
    flex: 1,
    minWidth: 0,
  },
  actionTitle: {
    color: '#2C3E3A',
    fontSize: 15,
    fontWeight: '700',
  },
  actionDetail: {
    color: '#64748B',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  mobileAccountActions: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
  },
  accountAction: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
    padding: 12,
  },
  signOutText: {
    color: '#2C3E3A',
    fontSize: 14,
    fontWeight: '600',
  },
  logoutText: {
    color: '#8A3026',
    fontSize: 14,
    fontWeight: '600',
  },
  successBanner: {
    backgroundColor: '#EDF7F0',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
  },
  successBannerFrame: {
    marginBottom: 10,
  },
  successText: {
    color: '#2E7D4C',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
});
