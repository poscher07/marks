import React, { PropsWithChildren, useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type AnimatedStyle = React.ComponentProps<typeof Animated.View>['style'];

type GeminiGlowBorderProps = PropsWithChildren<{
  active?: boolean;
  animatedStyle?: AnimatedStyle;
  borderRadius?: number;
  contentStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
}>;

const isWeb = Platform.OS === 'web';
const useNativeDriver = !isWeb;

export function GeminiGlowBorder({
  active,
  animatedStyle,
  borderRadius: providedBorderRadius,
  children,
  contentStyle,
  style,
}: GeminiGlowBorderProps) {
  const [pointerActive, setPointerActive] = useState(false);
  const [rotation] = useState(() => new Animated.Value(0));
  const [colorPhase] = useState(() => new Animated.Value(0));
  const [opacity] = useState(() => new Animated.Value(0));
  const isActive = active ?? pointerActive;
  const flattenedContentStyle = StyleSheet.flatten(contentStyle);
  const borderRadius = providedBorderRadius
    ?? (typeof flattenedContentStyle?.borderRadius === 'number' ? flattenedContentStyle.borderRadius : 16);

  const nativeBorderColor = colorPhase.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['#2C3E3A', '#52796F', '#E9D8A6'],
  });
  const rotationValue = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  useEffect(() => {
    let activeLoop: Animated.CompositeAnimation | undefined;
    const fade = Animated.timing(opacity, {
      toValue: isActive ? 1 : 0,
      duration: isActive ? 80 : 240,
      useNativeDriver,
    });
    fade.start();

    if (isActive) {
      const rotationLoop = Animated.loop(Animated.timing(rotation, {
        toValue: 1,
        duration: 2600,
        easing: Easing.linear,
        useNativeDriver: !isWeb,
      }));
      if (isWeb) {
        activeLoop = rotationLoop;
      } else {
        const colorLoop = Animated.loop(Animated.sequence([
          Animated.timing(colorPhase, {
            toValue: 1,
            duration: 1100,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
          Animated.timing(colorPhase, {
            toValue: 0,
            duration: 1100,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ]));
        activeLoop = Animated.parallel([rotationLoop, colorLoop]);
      }
      activeLoop.start();
    } else {
      rotation.stopAnimation();
      colorPhase.stopAnimation();
      rotation.setValue(0);
      colorPhase.setValue(0);
    }

    return () => {
      fade.stop();
      activeLoop?.stop();
    };
  }, [colorPhase, isActive, opacity, rotation]);

  const handlePointerEnter = () => {
    if (isWeb) setPointerActive(true);
  };
  const handlePointerLeave = () => {
    if (isWeb) setPointerActive(false);
  };
  const handleTouchStart = () => {
    if (!isWeb) setPointerActive(true);
  };
  const handleTouchEnd = () => {
    if (!isWeb) setPointerActive(false);
  };

  return (
    <Animated.View
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onTouchCancel={handleTouchEnd}
      onTouchEnd={handleTouchEnd}
      onTouchStart={handleTouchStart}
      style={[
        styles.frame,
        { borderRadius },
        style,
        isActive && styles.ambientGlow,
        animatedStyle,
      ]}
    >
      <View pointerEvents="none" style={[styles.ringClip, { borderRadius }]}>
        <Animated.View
          style={[
            styles.ring,
            isWeb
              ? styles.webRing
              : { borderColor: nativeBorderColor },
            {
              borderRadius,
              opacity,
              transform: [{ rotate: rotationValue }],
            },
          ]}
        >
          {!isWeb ? <View style={styles.nativeBeam} /> : null}
        </Animated.View>
      </View>
      <View
        style={[
          styles.content,
          contentStyle,
          { borderRadius: Math.max(0, borderRadius - 2), margin: 2 },
        ]}
      >
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    borderWidth: 1,
    overflow: 'visible',
    position: 'relative',
  },
  ambientGlow: {
    elevation: 8,
    shadowColor: '#52796F',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.24,
    shadowRadius: 10,
    ...(isWeb
      ? {
          boxShadow: '0 0 18px rgba(82, 121, 111, 0.34)',
        }
      : {}),
  },
  ringClip: {
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    top: 0,
    zIndex: 0,
  },
  ring: {
    borderWidth: 2,
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  webRing: {
    backgroundImage: 'conic-gradient(from 0deg, #2C3E3A, #52796F 32%, #E9D8A6 50%, #52796F 68%, #2C3E3A)',
    borderColor: 'transparent',
  },
  nativeBeam: {
    backgroundColor: '#E9D8A6',
    height: 2,
    left: '36%',
    position: 'absolute',
    top: -1,
    width: '28%',
  },
  content: {
    backgroundColor: '#FFFFFF',
    margin: 2,
    position: 'relative',
    zIndex: 1,
  },
});
