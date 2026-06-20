import React from 'react';
import { Image, ImageProps, StyleProp, ImageStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';

const AnimatedImage = Animated.createAnimatedComponent(Image);

interface FadeInImageProps extends Omit<ImageProps, 'style'> {
  style?: StyleProp<ImageStyle>;
  /** Fade duration in ms */
  duration?: number;
}

/**
 * Drop-in <Image> replacement that gently fades the photo in once it loads.
 * The surface behind it (card background / placeholder) shows through until then,
 * removing the jarring "pop" of remote images for a calmer, premium feel.
 *
 * Keeps the exact same `style` contract as <Image>, so it can replace an Image
 * one-to-one wherever a remote `source={{ uri }}` is used.
 */
export const FadeInImage: React.FC<FadeInImageProps> = ({
  style,
  duration = 320,
  onLoad,
  ...rest
}) => {
  const opacity = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <AnimatedImage
      {...rest}
      style={[style, animatedStyle]}
      onLoad={(e) => {
        opacity.value = withTiming(1, { duration, easing: Easing.out(Easing.quad) });
        onLoad?.(e);
      }}
    />
  );
};
