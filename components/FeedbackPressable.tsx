import React, { PropsWithChildren, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type FeedbackPressableProps = PropsWithChildren<{
  accessibilityLabel?: PressableProps['accessibilityLabel'];
  accessibilityRole?: PressableProps['accessibilityRole'];
  accessibilityState?: PressableProps['accessibilityState'];
  disabled?: boolean;
  onPress?: PressableProps['onPress'];
  style?: StyleProp<ViewStyle>;
  testID?: PressableProps['testID'];
}>;

export function FeedbackPressable({
  accessibilityLabel,
  accessibilityRole,
  accessibilityState,
  children,
  disabled = false,
  onPress,
  style,
  testID,
}: FeedbackPressableProps) {
  const [hovered, setHovered] = useState(false);

  if (!onPress) return <View style={style}>{children}</View>;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityState={accessibilityState}
      disabled={disabled}
      onHoverIn={() => {
        if (Platform.OS === 'web') setHovered(true);
      }}
      onHoverOut={() => {
        if (Platform.OS === 'web') setHovered(false);
      }}
      onPress={onPress}
      style={({ pressed }) => [
        style,
        !disabled && (pressed || (Platform.OS === 'web' && hovered)) && styles.feedback,
      ]}
      testID={testID}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  feedback: {
    opacity: 0.85,
  },
});
