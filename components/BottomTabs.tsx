import React from 'react';
import { router, usePathname } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import {
  LayoutDashboard,
  LogOut,
  Pencil,
  UserPlus,
  UserRoundCog,
  UsersRound,
} from 'lucide-react-native';
import { SpringMotionView } from './SpringMotionView';
import { useGradeStore } from '../store/useGradeStore';

const tabs = [
  { label: 'Home', route: '/dashboard', icon: LayoutDashboard },
  { label: 'Create', route: '/create-student', icon: UserPlus },
  { label: 'Update', route: '/update-student', icon: Pencil },
  { label: 'Students', route: '/student-list', icon: UsersRound },
] as const;

function useNavigationActions() {
  const setCurrentTeacher = useGradeStore((state) => state.setCurrentTeacher);

  const leaveTeacher = () => {
    setCurrentTeacher(null);
    router.replace('/login');
  };

  return { leaveTeacher };
}

export function DesktopNavigation() {
  const pathname = usePathname();
  const { leaveTeacher } = useNavigationActions();
  const status = useGradeStore((state) => state.cloudSyncStatus);
  const syncMessage = useGradeStore((state) => state.syncStatusMessage);
  const syncError = useGradeStore((state) => state.cloudSyncError);
  const syncing = status === 'syncing';
  const statusLabel = syncing
    ? 'Syncing'
    : status === 'error'
      ? 'Offline'
      : syncMessage ?? (syncError ? 'Sync unavailable' : 'All changes saved');

  return (
    <View style={styles.desktopBar}>
      <View style={styles.brand}>
        <Image
          accessibilityLabel="GradeScope logo"
          source={require('../assets/gradescope-logo.png')}
          resizeMode="contain"
          style={styles.logo}
        />
        <Text style={styles.brandName}>GradeScope</Text>
      </View>
      <View style={styles.desktopTabs}>
        {tabs.map(({ label, route, icon: Icon }) => {
          const selected = pathname === route || (route === '/dashboard' && pathname === '/');
          return (
            <SpringMotionView
              accessibilityState={{ selected }}
              key={route}
              onPress={() => router.replace(route)}
              style={[styles.desktopTab, selected && styles.desktopTabSelected]}
              animateOnMount={false}
              hoverScale={1.05}
            >
              <Icon size={16} color={selected ? '#2C3E3A' : '#64748B'} strokeWidth={2} />
              <Text style={[styles.desktopTabLabel, selected && styles.desktopTabLabelSelected]}>{label}</Text>
            </SpringMotionView>
          );
        })}
      </View>
      <View style={styles.desktopActions}>
        <View
          accessibilityLiveRegion="polite"
          style={[styles.syncPill, status === 'error' && styles.syncPillError]}
        >
          <View style={[styles.syncDot, syncing && styles.syncDotActive, status === 'error' && styles.syncDotError]} />
          <Text style={[styles.syncLabel, status === 'error' && styles.syncLabelError]} numberOfLines={1}>
            {statusLabel}
          </Text>
        </View>
        <SpringMotionView
          accessibilityLabel="Switch teacher"
          onPress={leaveTeacher}
          style={styles.iconButton}
          animateOnMount={false}
          hoverScale={1.05}
          tooltip="Switch teacher"
        >
          <UserRoundCog size={18} color="#2C3E3A" />
        </SpringMotionView>
        <SpringMotionView
          accessibilityLabel="Logout"
          onPress={leaveTeacher}
          style={[styles.iconButton, styles.logoutButton]}
          animateOnMount={false}
          hoverScale={1.05}
          tooltip="Logout"
        >
          <LogOut size={18} color="#8A3026" />
        </SpringMotionView>
      </View>
    </View>
  );
}

export function BottomTabs() {
  const pathname = usePathname();
  return (
    <View style={styles.mobileBar}>
      {tabs.map(({ label, route, icon: Icon }) => {
        const selected = pathname === route || (route === '/dashboard' && pathname === '/');
        return (
          <SpringMotionView
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            key={route}
            onPress={() => router.replace(route)}
            style={[styles.mobileTab, selected && styles.mobileTabSelected]}
            animateOnMount={false}
            hoverScale={1.05}
          >
            <Icon size={19} color={selected ? '#2C3E3A' : '#64748B'} strokeWidth={2} />
            <Text style={[styles.mobileLabel, selected && styles.mobileLabelSelected]}>{label}</Text>
          </SpringMotionView>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  desktopBar: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomColor: '#E2E8F0',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 72,
    paddingHorizontal: 16,
    width: '100%',
  },
  brand: {
    alignItems: 'center',
    flexDirection: 'row',
    minWidth: 145,
  },
  logo: {
    height: 30,
    width: 30,
  },
  brandName: {
    color: '#2C3E3A',
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 9,
  },
  desktopTabs: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 2,
  },
  desktopTab: {
    alignItems: 'center',
    borderRadius: 9,
    flexDirection: 'row',
    gap: 4,
    minHeight: 40,
    paddingHorizontal: 7,
  },
  desktopTabSelected: {
    backgroundColor: '#F5F0E6',
  },
  desktopTabLabel: {
    color: '#64748B',
    fontSize: 12,
    fontWeight: '600',
  },
  desktopTabLabelSelected: {
    color: '#2C3E3A',
  },
  desktopActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'flex-end',
    minWidth: 0,
  },
  syncPill: {
    alignItems: 'center',
    backgroundColor: '#F5F0E6',
    borderRadius: 20,
    flexDirection: 'row',
    maxWidth: 110,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  syncPillError: {
    backgroundColor: '#FFF2EE',
  },
  syncDot: {
    backgroundColor: '#48A879',
    borderRadius: 4,
    height: 7,
    marginRight: 7,
    width: 7,
  },
  syncDotActive: {
    backgroundColor: '#D39330',
  },
  syncDotError: {
    backgroundColor: '#B5473B',
  },
  syncLabel: {
    color: '#2C3E3A',
    fontSize: 11,
    fontWeight: '600',
  },
  syncLabelError: {
    color: '#8A3026',
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
    borderRadius: 10,
    borderWidth: 1,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  logoutButton: {
    backgroundColor: '#FFF8F6',
  },
  mobileBar: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopColor: '#E2E8F0',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: 5,
    paddingHorizontal: 8,
    paddingTop: 6,
  },
  mobileTab: {
    alignItems: 'center',
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingVertical: 4,
  },
  mobileTabSelected: {
    backgroundColor: '#F5F0E6',
  },
  mobileLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },
  mobileLabelSelected: {
    color: '#2C3E3A',
  },
});
