import React, { PropsWithChildren, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const useNativeDriver = Platform.OS !== 'web';

type NeumorphicButtonProps = PropsWithChildren<{
  accessibilityLabel?: PressableProps['accessibilityLabel'];
  accessibilityRole?: PressableProps['accessibilityRole'];
  accessibilityState?: PressableProps['accessibilityState'];
  disabled?: boolean;
  glowColor?: string;
  onPress?: PressableProps['onPress'];
  style?: StyleProp<ViewStyle>;
  testID?: PressableProps['testID'];
  tooltip?: string;
}>;

export function NeumorphicButton({
  accessibilityLabel,
  accessibilityRole,
  accessibilityState,
  children,
  disabled = false,
  glowColor = '#10B981',
  onPress,
  style,
  testID,
  tooltip,
}: NeumorphicButtonProps) {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  const [feedback] = useState(() => new Animated.Value(0));
  const [pulse] = useState(() => new Animated.Value(0));
  const [tooltipOpacity] = useState(() => new Animated.Value(0));
  const hoveredRef = useRef(false);
  const pressedRef = useRef(false);
  const focusedRef = useRef(false);

  const animateFeedback = (nextPressed = pressedRef.current, nextHovered = hoveredRef.current, nextFocused = focusedRef.current) => {
    const target = disabled ? 0 : nextPressed ? -1 : nextHovered || nextFocused ? 1 : 0;
    Animated.spring(feedback, {
      toValue: target,
      stiffness: 320,
      damping: 26,
      mass: 0.7,
      useNativeDriver,
    }).start();
  };

  useEffect(() => {
    if (!hovered || disabled) {
      tooltipOpacity.stopAnimation();
      Animated.timing(tooltipOpacity, {
        toValue: 0,
        duration: 120,
        useNativeDriver,
      }).start();
      return;
    }

    const breathing = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1050,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1050,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver,
        }),
      ]),
    );
    breathing.start();
    Animated.timing(tooltipOpacity, {
      toValue: 1,
      duration: 170,
      useNativeDriver,
    }).start();

    return () => breathing.stop();
  }, [disabled, hovered, pulse, tooltipOpacity]);

  if (!onPress) return <>{children}</>;

  const scale = feedback.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [0.98, 1, 1.06],
  });
  const lift = feedback.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [0, 0, -2],
  });
  const glowOpacity = hovered
    ? pulse.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.48] })
    : feedback.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.42, 0, 0.34] });
  const active = !disabled && (hovered || pressed || focused);
  const platformSurfaceStyle: ViewStyle = Platform.OS === 'web'
    ? {
        boxShadow: pressed
          ? 'inset 6px 6px 12px #C5CDD8, inset -6px -6px 12px #FFFFFF'
          : '7px 7px 15px #C5CDD8, -7px -7px 15px #FFFFFF',
        borderColor: 'transparent',
      }
    : {
        borderColor: '#FFFFFF',
        borderWidth: 1,
        elevation: active ? 6 : 3,
        shadowColor: active ? glowColor : '#C5CDD8',
        shadowOffset: { width: 3, height: 4 },
        shadowOpacity: active ? 0.32 : 0.2,
        shadowRadius: active ? 14 : 8,
      };

  const setHoveredState = (value: boolean) => {
    hoveredRef.current = value;
    setHovered(value);
    animateFeedback(pressedRef.current, value, focusedRef.current);
  };

  const setPressedState = (value: boolean) => {
    pressedRef.current = value;
    setPressed(value);
    animateFeedback(value, hoveredRef.current, focusedRef.current);
  };

  const setFocusedState = (value: boolean) => {
    focusedRef.current = value;
    setFocused(value);
    animateFeedback(pressedRef.current, hoveredRef.current, value);
  };

  return (
    <AnimatedPressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityState={accessibilityState}
      disabled={disabled}
      onBlur={() => setFocusedState(false)}
      onFocus={() => setFocusedState(true)}
      onHoverIn={() => {
        if (Platform.OS === 'web' && !disabled) setHoveredState(true);
      }}
      onHoverOut={() => {
        if (Platform.OS === 'web') setHoveredState(false);
      }}
      onPress={onPress}
      onPressIn={() => setPressedState(true)}
      onPressOut={() => setPressedState(false)}
      style={[
        style,
        styles.interactive,
        platformSurfaceStyle,
        {
          transform: [{ scale }, { translateY: lift }],
        },
      ]}
      testID={testID}
    >
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[
          styles.glow,
          {
            backgroundColor: '#E6EBF1',
            borderRadius: 16,
            boxShadow: Platform.OS === 'web' ? `0 0 22px ${glowColor}` : undefined,
            elevation: 0,
            opacity: glowOpacity,
            shadowColor: glowColor,
            shadowOpacity: Platform.OS === 'web' ? 0 : 0.45,
            shadowRadius: 22,
          },
        ]}
      />
      {children}
      {tooltip && Platform.OS === 'web' ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.tooltip,
            {
              opacity: tooltipOpacity,
              transform: [
                {
                  translateY: tooltipOpacity.interpolate({
                    inputRange: [0, 1],
                    outputRange: [5, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.tooltipText}>{tooltip}</Text>
        </Animated.View>
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  interactive: {
    overflow: 'visible',
  },
  glow: {
    bottom: -1,
    left: -1,
    position: 'absolute',
    right: -1,
    top: -1,
  },
  tooltip: {
    alignSelf: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 8,
    bottom: '100%',
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    position: 'absolute',
    zIndex: 20,
  },
  tooltipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
  },
});
