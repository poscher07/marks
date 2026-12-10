import React, { PropsWithChildren, useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type SpringMotionViewProps = PropsWithChildren<{
  accessibilityLabel?: PressableProps['accessibilityLabel'];
  accessibilityRole?: PressableProps['accessibilityRole'];
  accessibilityState?: PressableProps['accessibilityState'];
  animateOnFocus?: boolean;
  animateOnMount?: boolean;
  disabled?: boolean;
  glow?: boolean;
  onPress?: PressableProps['onPress'];
  style?: StyleProp<ViewStyle>;
  testID?: PressableProps['testID'];
}>;

const useNativeDriver = Platform.OS !== 'web';

function springTo(value: Animated.Value, toValue: number) {
  return Animated.spring(value, {
    toValue,
    tension: 210,
    friction: 20,
    useNativeDriver,
  });
}

export function SpringMotionView({
  accessibilityLabel,
  accessibilityRole,
  accessibilityState,
  animateOnFocus = false,
  animateOnMount = true,
  children,
  disabled = false,
  glow = false,
  onPress,
  style,
  testID,
}: SpringMotionViewProps) {
  const [entrance] = useState(() => new Animated.Value(animateOnMount || animateOnFocus ? 0 : 1));
  const [pressScale] = useState(() => new Animated.Value(1));
  const entranceScale = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1],
  });

  useFocusEffect(
    useCallback(() => {
      if (!animateOnFocus) return undefined;
      entrance.setValue(0);
      const animation = springTo(entrance, 1);
      animation.start();
      return () => animation.stop();
    }, [animateOnFocus, entrance]),
  );

  useEffect(() => {
    if (!animateOnMount || animateOnFocus) return undefined;
    const animation = springTo(entrance, 1);
    animation.start();
    return () => animation.stop();
  }, [animateOnFocus, animateOnMount, entrance]);

  const animatePressIn = useCallback(() => {
    if (!disabled) springTo(pressScale, 0.965).start();
  }, [disabled, pressScale]);
  const animatePressOut = useCallback(() => {
    springTo(pressScale, 1).start();
  }, [pressScale]);

  const content = (
    <Animated.View
      style={[
        style,
        glow && styles.glow,
        {
          opacity: entrance,
          transform: [{ scale: entranceScale }, { scale: pressScale }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityState={accessibilityState}
      disabled={disabled}
      onPress={onPress}
      onPressIn={animatePressIn}
      onPressOut={animatePressOut}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glow: {
    borderColor: '#D5CBB8',
    borderWidth: 1,
    elevation: 7,
    shadowColor: '#273A37',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '0px 4px 16px rgba(213, 203, 184, 0.42), 0px 2px 8px rgba(39, 58, 55, 0.20)',
        }
      : {}),
  },
});
