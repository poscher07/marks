import React, { PropsWithChildren } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SpringMotionView } from './SpringMotionView';
import { useGradeStore } from '../store/useGradeStore';

const colors = {
  background: '#f5f7fb',
  ink: '#172033',
  muted: '#64748b',
  primary: '#273A37',
  cream: '#D5CBB8',
  border: '#dce3ef',
  white: '#ffffff',
};

export function PageFrame({ children }: PropsWithChildren) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <CloudSyncBanner />
      <SpringMotionView style={styles.pageContent} animateOnMount={false} animateOnFocus>
        {children}
      </SpringMotionView>
    </SafeAreaView>
  );
}

function CloudSyncBanner() {
  const status = useGradeStore((state) => state.cloudSyncStatus);
  const message = useGradeStore((state) => state.cloudSyncError);
  const syncMessage = useGradeStore((state) => state.syncStatusMessage);
  if (status === 'idle' && !syncMessage) return null;

  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[styles.cloudSyncBanner, status === 'error' && styles.cloudSyncError]}
    >
      {status === 'syncing' ? 'Syncing with cloud...' : syncMessage ?? message ?? 'Cloud sync is unavailable. Your records are safe locally.'}
    </Text>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.header}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function Surface({ children, style }: PropsWithChildren & { style?: ViewStyle }) {
  return <View style={[styles.surface, style]}>{children}</View>;
}

type TextFieldProps = TextInputProps & { label: string };

export function TextField({ label, style, ...inputProps }: TextFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        placeholderTextColor="#94a3b8"
        style={[styles.input, style]}
      />
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  disabled = false,
  secondary = false,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <SpringMotionView
      disabled={disabled}
      onPress={onPress}
      style={[
        styles.button,
        secondary && styles.secondaryButton,
        disabled && styles.disabledButton,
      ]}
      glow
      animateOnMount={false}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{title}</Text>
    </SpringMotionView>
  );
}

export function LinkButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <SpringMotionView onPress={onPress} style={styles.linkButton} animateOnMount={false}>
      <Text style={styles.linkText}>{title}</Text>
    </SpringMotionView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  pageContent: {
    flex: 1,
  },
  cloudSyncBanner: {
    backgroundColor: '#f3eee3',
    color: colors.primary,
    fontSize: 13,
    paddingHorizontal: 16,
    paddingVertical: 8,
    textAlign: 'center',
  },
  cloudSyncError: {
    backgroundColor: '#fff2ee',
    color: '#8a3026',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 18,
  },
  title: {
    color: colors.ink,
    fontSize: 26,
    fontWeight: '700',
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 5,
  },
  surface: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 7,
  },
  input: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  button: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderColor: colors.cream,
    borderRadius: 11,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 48,
    paddingHorizontal: 16,
  },
  secondaryButton: {
    backgroundColor: '#F3EEE3',
  },
  disabledButton: {
    opacity: 0.55,
  },
  buttonText: {
    color: '#F8F3E9',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButtonText: {
    color: colors.primary,
  },
  linkButton: {
    alignItems: 'center',
    padding: 12,
  },
  linkText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});
