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
import { NeumorphicButton } from './NeumorphicButton';
import { BottomTabs, DesktopNavigation } from './BottomTabs';
import { useGradeStore } from '../store/useGradeStore';

const colors = {
  background: '#E6EBF1',
  ink: '#1E293B',
  muted: '#475569',
  primary: '#1E293B',
  border: '#FFFFFF',
  white: '#E6EBF1',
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
  return <View style={[styles.surfaceFrame, styles.surface]}>{children}</View>;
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
  glowColor = '#10B981',
  tooltip,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  glowColor?: string;
  tooltip?: string;
}) {
  return (
    <NeumorphicButton
      accessibilityLabel={title}
      disabled={disabled}
      glowColor={glowColor}
      onPress={onPress}
      tooltip={tooltip}
      style={[
        styles.button,
        secondary && styles.secondaryButton,
        disabled && styles.disabledButton,
      ]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{title}</Text>
    </NeumorphicButton>
  );
}

export function LinkButton({
  title,
  onPress,
  glowColor = '#10B981',
}: {
  title: string;
  onPress: () => void;
  glowColor?: string;
}) {
  return (
    <NeumorphicButton glowColor={glowColor} onPress={onPress} style={styles.linkButton}>
      <Text style={styles.linkText}>{title}</Text>
    </NeumorphicButton>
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
    backgroundColor: colors.background,
    borderColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: 18,
    flexDirection: 'row',
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 7,
    ...(Platform.OS === 'web'
      ? { boxShadow: '3px 3px 7px #C5CDD8, -3px -3px 7px #FFFFFF' }
      : { elevation: 2 }),
  },
  cloudSyncError: {
    backgroundColor: '#FEE2E2',
  },
  statusDot: {
    backgroundColor: '#F59E0B',
    borderRadius: 4,
    height: 7,
    marginRight: 7,
    width: 7,
  },
  errorDot: {
    backgroundColor: '#EF4444',
  },
  cloudSyncText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  cloudSyncErrorText: {
    color: '#B91C1C',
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
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    padding: 22,
    shadowColor: '#C5CDD8',
    shadowOffset: { width: 5, height: 5 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 3,
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '7px 7px 15px #C5CDD8, -7px -7px 15px #FFFFFF',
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
    backgroundColor: colors.background,
    borderColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 16,
    minHeight: 48,
    paddingHorizontal: 12,
    ...(Platform.OS === 'web'
      ? { boxShadow: 'inset 4px 4px 8px #C5CDD8, inset -4px -4px 8px #FFFFFF' }
      : {}),
  },
  button: {
    alignItems: 'center',
    backgroundColor: colors.background,
    borderColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 48,
    paddingHorizontal: 16,
    ...(Platform.OS === 'web'
      ? { boxShadow: '7px 7px 15px #C5CDD8, -7px -7px 15px #FFFFFF' }
      : {}),
  },
  secondaryButton: {
    backgroundColor: colors.background,
    borderColor: '#FFFFFF',
  },
  disabledButton: {
    opacity: 0.55,
  },
  buttonText: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryButtonText: {
    color: colors.ink,
  },
  linkButton: {
    alignItems: 'center',
    backgroundColor: colors.background,
    borderColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    ...(Platform.OS === 'web'
      ? { boxShadow: '5px 5px 10px #C5CDD8, -5px -5px 10px #FFFFFF' }
      : {}),
  },
  linkText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
});
