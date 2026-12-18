import React, { useCallback, useEffect } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ChevronRight, LogOut, Pencil, UserPlus, UserRoundCog, UsersRound } from 'lucide-react-native';
import { PageFrame, PageHeader, Surface } from '../components/GradeUI';
import { NeumorphicButton } from '../components/NeumorphicButton';
import { useGradeStore } from '../store/useGradeStore';
import { getGreeting } from '../utils/grades';

const actions = [
  { title: 'Create New Student Record', detail: 'Add a student and their first test.', route: '/create-student', icon: UserPlus, glowColor: '#10B981' },
  { title: 'Update Existing Student Record', detail: 'Update marks or record another test.', route: '/update-student', icon: Pencil, glowColor: '#3B82F6' },
  { title: 'Student List', detail: 'Browse reports sorted by roll number.', route: '/student-list', icon: UsersRound, glowColor: '#3B82F6' },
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
            <View style={styles.successBanner}>
              <Text style={styles.successText}>{notice}</Text>
            </View>
          ) : null}
          <View style={[styles.actionsGrid, isDesktop && styles.actionsGridDesktop]}>
            {actions.map((action) => {
              const Icon = action.icon;
              return (
                <NeumorphicButton
                  accessibilityLabel={action.title}
                  glowColor={action.glowColor}
                  key={action.route}
                  onPress={() => router.push(action.route)}
                  style={[styles.action, isDesktop && styles.actionDesktop]}
                >
                  <View style={styles.actionIcon}>
                    <Icon size={21} color={action.glowColor} strokeWidth={2} />
                  </View>
                  <View style={styles.actionCopy}>
                    <Text style={styles.actionTitle}>{action.title}</Text>
                    <Text style={styles.actionDetail}>{action.detail}</Text>
                  </View>
                  <ChevronRight size={19} color="#475569" />
                </NeumorphicButton>
              );
            })}
          </View>
          {!isDesktop ? (
            <View style={styles.mobileAccountActions}>
              <NeumorphicButton
                glowColor="#F59E0B"
                onPress={() => {
                  setCurrentTeacher(null);
                  router.replace('/login');
                }}
                style={styles.accountAction}
              >
                <UserRoundCog size={17} color="#F59E0B" />
                <Text style={styles.signOutText}>Switch teacher</Text>
              </NeumorphicButton>
              <NeumorphicButton
                glowColor="#EF4444"
                onPress={() => {
                  setCurrentTeacher(null);
                  router.replace('/login');
                }}
                style={[styles.accountAction, styles.logoutAction]}
              >
                <LogOut size={17} color="#EF4444" />
                <Text style={styles.logoutText}>Logout</Text>
              </NeumorphicButton>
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
    color: '#1E293B',
    fontSize: 32,
    fontWeight: '700',
  },
  caption: {
    color: '#475569',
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
    backgroundColor: '#E6EBF1',
    borderColor: '#FFFFFF',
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
    backgroundColor: '#E6EBF1',
    borderRadius: 9999,
    height: 46,
    justifyContent: 'center',
    marginRight: 13,
    width: 46,
    ...(Platform.OS === 'web'
      ? { boxShadow: '4px 4px 8px #C5CDD8, -4px -4px 8px #FFFFFF' }
      : { borderColor: '#FFFFFF', borderWidth: 1, elevation: 2 }),
  },
  actionCopy: {
    flex: 1,
    minWidth: 0,
  },
  actionTitle: {
    color: '#1E293B',
    fontSize: 15,
    fontWeight: '700',
  },
  actionDetail: {
    color: '#475569',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
  },
  mobileAccountActions: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 4,
    gap: 8,
  },
  accountAction: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
    padding: 12,
    backgroundColor: '#E6EBF1',
    borderColor: '#FFFFFF',
    borderRadius: 9999,
    borderWidth: 1,
    ...(Platform.OS === 'web'
      ? { boxShadow: '4px 4px 8px #C5CDD8, -4px -4px 8px #FFFFFF' }
      : { elevation: 2 }),
  },
  signOutText: {
    color: '#1E293B',
    fontSize: 14,
    fontWeight: '600',
  },
  logoutText: {
    color: '#B91C1C',
    fontSize: 14,
    fontWeight: '600',
  },
  successBanner: {
    backgroundColor: '#E6EBF1',
    borderColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
    padding: 12,
    alignItems: 'center',
    ...(Platform.OS === 'web'
      ? { boxShadow: '4px 4px 8px #C5CDD8, -4px -4px 8px #FFFFFF' }
      : { elevation: 2 }),
  },
  successText: {
    color: '#047857',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  logoutAction: {
    marginLeft: 0,
  },
});
