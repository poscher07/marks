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
import { GeminiGlowBorder } from './GeminiGlowBorder';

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

function splitMotionStyle(style?: StyleProp<ViewStyle>) {
  const flattened = StyleSheet.flatten(style) ?? {};
  const contentStyle = { ...flattened };
  const layoutStyle: ViewStyle = {
    alignSelf: flattened.alignSelf,
    flex: flattened.flex,
    flexBasis: flattened.flexBasis,
    flexGrow: flattened.flexGrow,
    flexShrink: flattened.flexShrink,
    height: flattened.height,
    maxHeight: flattened.maxHeight,
    maxWidth: flattened.maxWidth,
    minHeight: flattened.minHeight,
    minWidth: flattened.minWidth,
    width: flattened.width,
    margin: flattened.margin,
    marginBottom: flattened.marginBottom,
    marginEnd: flattened.marginEnd,
    marginHorizontal: flattened.marginHorizontal,
    marginLeft: flattened.marginLeft,
    marginRight: flattened.marginRight,
    marginStart: flattened.marginStart,
    marginTop: flattened.marginTop,
    marginVertical: flattened.marginVertical,
  };
  delete contentStyle.alignSelf;
  delete contentStyle.flex;
  delete contentStyle.flexBasis;
  delete contentStyle.flexGrow;
  delete contentStyle.flexShrink;
  delete contentStyle.height;
  delete contentStyle.maxHeight;
  delete contentStyle.maxWidth;
  delete contentStyle.width;
  delete contentStyle.margin;
  delete contentStyle.marginBottom;
  delete contentStyle.marginEnd;
  delete contentStyle.marginHorizontal;
  delete contentStyle.marginLeft;
  delete contentStyle.marginRight;
  delete contentStyle.marginStart;
  delete contentStyle.marginTop;
  delete contentStyle.marginVertical;
  delete contentStyle.borderColor;
  delete contentStyle.borderWidth;
  return { contentStyle, layoutStyle };
}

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
  hoverScale = 1.05,
  onPress,
  style,
  testID,
  tooltip,
}: SpringMotionViewProps) {
  const [entrance] = useState(() => new Animated.Value(animateOnMount || animateOnFocus ? 0 : 1));
  const [pressScale] = useState(() => new Animated.Value(1));
  const [hover] = useState(() => new Animated.Value(0));
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const { contentStyle, layoutStyle } = splitMotionStyle(style);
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
    setIsPressed(true);
    if (!disabled) springTo(pressScale, isHovered ? 0.98 / hoverScale : 0.98).start();
  }, [disabled, hoverScale, isHovered, pressScale]);
  const animatePressOut = useCallback(() => {
    setIsPressed(false);
    springTo(pressScale, 1).start();
  }, [pressScale]);
  const animateHover = useCallback((active: boolean) => {
    if (Platform.OS !== 'web') return;
    setIsHovered(active);
    springTo(hover, active ? 1 : 0).start();
  }, [hover]);

  const content = (
    <GeminiGlowBorder
      active={onPress ? isHovered || isPressed : undefined}
      style={onPress ? styles.fill : layoutStyle}
      contentStyle={contentStyle}
      animatedStyle={{
        opacity: entrance,
        transform: [
          { scale: entranceScale },
          { scale: hoverScaleValue },
          { scale: pressScale },
          { translateY: hoverLift },
        ],
      }}
    >
      {children}
    </GeminiGlowBorder>
  );

  if (!onPress) return content;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityState={accessibilityState}
      disabled={disabled}
      style={layoutStyle}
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
  fill: {
    flex: 1,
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
