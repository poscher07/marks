import React from 'react';
import { router, usePathname } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const tabs = [
  { label: 'Create', route: '/create-student' },
  { label: 'Update', route: '/update-student' },
  { label: 'Students', route: '/student-list' },
] as const;

export function BottomTabs() {
  const pathname = usePathname();
  return (
    <View style={styles.bar}>
      {tabs.map((tab) => {
        const selected = pathname === tab.route;
        return (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ selected }}
            key={tab.route}
            onPress={() => router.replace(tab.route)}
            style={styles.tab}
          >
            <Text style={[styles.label, selected && styles.selected]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#ffffff',
    borderTopColor: '#dce3ef',
    borderTopWidth: 1,
    flexDirection: 'row',
    paddingBottom: 6,
  },
  tab: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    minHeight: 54,
  },
  label: {
    color: '#64748b',
    fontSize: 13,
    fontWeight: '600',
  },
  selected: {
    color: '#3157d5',
  },
});
