import React, { PropsWithChildren, useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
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
  hoverScale?: number;
  onPress?: PressableProps['onPress'];
  style?: StyleProp<ViewStyle>;
  testID?: PressableProps['testID'];
  tooltip?: string;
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
  hoverScale = 1.04,
  onPress,
  style,
  testID,
  tooltip,
}: SpringMotionViewProps) {
  const [entrance] = useState(() => new Animated.Value(animateOnMount || animateOnFocus ? 0 : 1));
  const [pressScale] = useState(() => new Animated.Value(1));
  const [hover] = useState(() => new Animated.Value(0));
  const [isHovered, setIsHovered] = useState(false);
  const entranceScale = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1],
  });
  const hoverScaleValue = hover.interpolate({
    inputRange: [0, 1],
    outputRange: [1, hoverScale],
  });
  const hoverLift = hover.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -3],
  });
  const tooltipScale = hover.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1],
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
    if (!disabled) springTo(pressScale, isHovered ? 0.98 / hoverScale : 0.98).start();
  }, [disabled, hoverScale, isHovered, pressScale]);
  const animatePressOut = useCallback(() => {
    springTo(pressScale, 1).start();
  }, [pressScale]);
  const animateHover = useCallback((active: boolean) => {
    if (Platform.OS !== 'web') return;
    setIsHovered(active);
    springTo(hover, active ? 1 : 0).start();
  }, [hover]);

  const content = (
    <Animated.View
      style={[
        style,
        glow && styles.glow,
        isHovered && styles.hoverGlow,
        {
          opacity: entrance,
          transform: [
            { scale: entranceScale },
            { scale: hoverScaleValue },
            { scale: pressScale },
            { translateY: hoverLift },
          ],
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
      onHoverIn={() => animateHover(true)}
      onHoverOut={() => animateHover(false)}
      testID={testID}
    >
      {content}
      {tooltip && Platform.OS === 'web' ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.tooltip,
            {
              opacity: hover,
              transform: [{ scale: tooltipScale }, { translateY: hoverLift }],
            },
          ]}
        >
          <Text style={styles.tooltipText}>{tooltip}</Text>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glow: {
    borderColor: '#E2E8F0',
    borderWidth: 1,
  },
  hoverGlow: {
    elevation: 4,
    shadowColor: '#2C3E3A',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '0 10px 24px rgba(44, 62, 58, 0.16)',
        }
      : {}),
  },
  tooltip: {
    alignSelf: 'center',
    backgroundColor: '#2C3E3A',
    borderRadius: 7,
    bottom: '100%',
    marginBottom: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
    position: 'absolute',
    zIndex: 10,
  },
  tooltipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
});
