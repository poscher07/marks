import React from 'react';
import { router, usePathname } from 'expo-router';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import {
  LayoutDashboard,
  LogOut,
  Pencil,
  UserPlus,
  UserRoundCog,
  UsersRound,
} from 'lucide-react-native';
import { NeumorphicButton } from './NeumorphicButton';
import { useGradeStore } from '../store/useGradeStore';

const tabs = [
  { label: 'Home', route: '/dashboard', icon: LayoutDashboard, glowColor: '#10B981' },
  { label: 'Create', route: '/create-student', icon: UserPlus, glowColor: '#10B981' },
  { label: 'Update', route: '/update-student', icon: Pencil, glowColor: '#3B82F6' },
  { label: 'Students', route: '/student-list', icon: UsersRound, glowColor: '#3B82F6' },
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
        {tabs.map(({ label, route, icon: Icon, glowColor }) => {
          const selected = pathname === route || (route === '/dashboard' && pathname === '/');
          return (
            <NeumorphicButton
              accessibilityState={{ selected }}
              glowColor={glowColor}
              key={route}
              onPress={() => router.replace(route)}
              style={[styles.desktopTab, selected && styles.desktopTabSelected]}
            >
              <Icon size={16} color={selected ? glowColor : '#475569'} strokeWidth={2} />
              <Text style={[styles.desktopTabLabel, selected && styles.desktopTabLabelSelected]}>{label}</Text>
            </NeumorphicButton>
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
        <NeumorphicButton
          accessibilityLabel="Switch teacher"
          glowColor="#F59E0B"
          onPress={leaveTeacher}
          style={styles.iconButton}
          tooltip="Switch teacher"
        >
          <UserRoundCog size={18} color="#F59E0B" />
        </NeumorphicButton>
        <NeumorphicButton
          accessibilityLabel="Logout"
          glowColor="#EF4444"
          onPress={leaveTeacher}
          style={[styles.iconButton, styles.logoutButton]}
          tooltip="Logout"
        >
          <LogOut size={18} color="#EF4444" />
        </NeumorphicButton>
      </View>
    </View>
  );
}

export function BottomTabs() {
  const pathname = usePathname();
  return (
    <View style={styles.mobileBar}>
      {tabs.map(({ label, route, icon: Icon, glowColor }) => {
        const selected = pathname === route || (route === '/dashboard' && pathname === '/');
        return (
          <NeumorphicButton
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            glowColor={glowColor}
            key={route}
            onPress={() => router.replace(route)}
            style={[styles.mobileTab, selected && styles.mobileTabSelected]}
          >
            <Icon size={19} color={selected ? glowColor : '#475569'} strokeWidth={2} />
            <Text style={[styles.mobileLabel, selected && styles.mobileLabelSelected]}>{label}</Text>
          </NeumorphicButton>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  desktopBar: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#E6EBF1',
    borderBottomColor: '#FFFFFF',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 72,
    paddingHorizontal: 16,
    width: '100%',
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 4px 10px rgba(197, 205, 216, 0.45)' }
      : { elevation: 2 }),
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
    color: '#1E293B',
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
    backgroundColor: '#E6EBF1',
    borderRadius: 12,
    ...(Platform.OS === 'web'
      ? { boxShadow: 'inset 3px 3px 6px #C5CDD8, inset -3px -3px 6px #FFFFFF' }
      : {}),
  },
  desktopTabLabel: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  desktopTabLabelSelected: {
    color: '#1E293B',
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
    backgroundColor: '#E6EBF1',
    borderColor: '#FFFFFF',
    borderWidth: 1,
    ...(Platform.OS === 'web'
      ? { boxShadow: '3px 3px 7px #C5CDD8, -3px -3px 7px #FFFFFF' }
      : { elevation: 2 }),
    borderRadius: 20,
    flexDirection: 'row',
    maxWidth: 110,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  syncPillError: {
    backgroundColor: '#E6EBF1',
  },
  syncDot: {
    backgroundColor: '#10B981',
    borderRadius: 4,
    height: 7,
    marginRight: 7,
    width: 7,
  },
  syncDotActive: {
    backgroundColor: '#F59E0B',
  },
  syncDotError: {
    backgroundColor: '#EF4444',
  },
  syncLabel: {
    color: '#1E293B',
    fontSize: 11,
    fontWeight: '600',
  },
  syncLabelError: {
    color: '#B91C1C',
  },
  iconButton: {
    alignItems: 'center',
    backgroundColor: '#E6EBF1',
    borderColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  logoutButton: {
    backgroundColor: '#E6EBF1',
  },
  mobileBar: {
    alignItems: 'center',
    backgroundColor: '#E6EBF1',
    borderTopColor: '#FFFFFF',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingBottom: 5,
    paddingHorizontal: 8,
    paddingTop: 6,
    ...(Platform.OS === 'web'
      ? { boxShadow: '0 -4px 10px rgba(197, 205, 216, 0.45)' }
      : { elevation: 4 }),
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
    backgroundColor: '#E6EBF1',
    borderRadius: 12,
    ...(Platform.OS === 'web'
      ? { boxShadow: 'inset 3px 3px 6px #C5CDD8, inset -3px -3px 6px #FFFFFF' }
      : {}),
  },
  mobileLabel: {
    color: '#475569',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 3,
  },
  mobileLabelSelected: {
    color: '#1E293B',
  },
});
