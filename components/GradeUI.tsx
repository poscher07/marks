import React, { PropsWithChildren } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SpringMotionView } from './SpringMotionView';
import { BottomTabs, DesktopNavigation } from './BottomTabs';
import { GeminiGlowBorder } from './GeminiGlowBorder';
import { useGradeStore } from '../store/useGradeStore';

const colors = {
  background: '#F8FAFC',
  ink: '#2C3E3A',
  muted: '#64748B',
  primary: '#2C3E3A',
  cream: '#F5F0E6',
  border: '#E2E8F0',
  white: '#FFFFFF',
};

export function PageFrame({ children, variant = 'app' }: PropsWithChildren<{ variant?: 'app' | 'auth' }>) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  return (
    <SafeAreaView style={styles.safeArea}>
      {variant === 'app' && isDesktop ? <DesktopNavigation /> : null}
      <CloudSyncBanner visible={!isDesktop || variant === 'auth'} />
      <View
        style={[
          styles.pageContent,
          isDesktop && styles.desktopPageContent,
          variant === 'auth' && styles.authPageContent,
        ]}
      >
        {children}
      </View>
      {variant === 'app' && !isDesktop ? <BottomTabs /> : null}
    </SafeAreaView>
  );
}

function CloudSyncBanner({ visible }: { visible: boolean }) {
  const status = useGradeStore((state) => state.cloudSyncStatus);
  const message = useGradeStore((state) => state.cloudSyncError);
  const syncMessage = useGradeStore((state) => state.syncStatusMessage);
  if (!visible || (status === 'idle' && !syncMessage)) return null;

  return (
    <View style={styles.statusRow}>
      <View
        accessibilityLiveRegion="polite"
        style={[styles.cloudSyncBanner, status === 'error' && styles.cloudSyncError]}
      >
        <View style={[styles.statusDot, status === 'error' && styles.errorDot]} />
        <Text style={[styles.cloudSyncText, status === 'error' && styles.cloudSyncErrorText]} numberOfLines={1}>
          {status === 'syncing'
            ? 'Syncing with cloud...'
            : syncMessage ?? message ?? 'Cloud sync is unavailable. Your records are safe locally.'}
        </Text>
      </View>
    </View>
  );
}

export function PageHeader({
  title,
  subtitle,
  centered = false,
}: {
  title: string;
  subtitle?: string;
  centered?: boolean;
}) {
  return (
    <View style={[styles.header, centered && styles.centeredHeader]}>
      <Text style={[styles.title, centered && styles.centeredText]}>{title}</Text>
      {subtitle ? <Text style={[styles.subtitle, centered && styles.centeredText]}>{subtitle}</Text> : null}
    </View>
  );
}

export function Surface({ children }: PropsWithChildren) {
  return (
    <GeminiGlowBorder style={styles.surfaceFrame} contentStyle={styles.surface}>
      {children}
    </GeminiGlowBorder>
  );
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
  tooltip,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  tooltip?: string;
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
      tooltip={tooltip}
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
    width: '100%',
  },
  desktopPageContent: {
    alignSelf: 'center',
    maxWidth: 1000,
  },
  authPageContent: {
    alignSelf: 'center',
    maxWidth: 460,
  },
  statusRow: {
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  cloudSyncBanner: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#F5F0E6',
    borderRadius: 18,
    flexDirection: 'row',
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  cloudSyncError: {
    backgroundColor: '#FFF2EE',
  },
  statusDot: {
    backgroundColor: '#D39330',
    borderRadius: 4,
    height: 7,
    marginRight: 7,
    width: 7,
  },
  errorDot: {
    backgroundColor: '#B5473B',
  },
  cloudSyncText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  cloudSyncErrorText: {
    color: '#8A3026',
  },
  header: {
    paddingHorizontal: 4,
    paddingTop: 2,
    paddingBottom: 18,
  },
  centeredHeader: {
    alignItems: 'center',
  },
  centeredText: {
    textAlign: 'center',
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
    borderRadius: 20,
    padding: 22,
    shadowColor: '#2C3E3A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '0 4px 18px rgba(44, 62, 58, 0.06)',
        }
      : {}),
  },
  surfaceFrame: {
    marginBottom: 12,
    marginHorizontal: 16,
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
    backgroundColor: '#FAFBFC',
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
    borderColor: colors.primary,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 48,
    paddingHorizontal: 16,
  },
  secondaryButton: {
    backgroundColor: colors.cream,
    borderColor: colors.border,
  },
  disabledButton: {
    opacity: 0.55,
  },
  buttonText: {
    color: '#FFFFFF',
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
