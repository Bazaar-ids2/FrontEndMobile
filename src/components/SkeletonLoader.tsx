import React from 'react';
import { View, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { BORDER_RADIUS } from '@/constants/colors';
import { useColors } from '@context/ThemeContext';
import { SPACING } from '@/constants/spacing';

interface SkeletonLoaderProps {
  /** Height of the skeleton */
  height: number;

  /** Width of the skeleton, can be number or percentage string */
  width?: number | string;

  /** Border radius */
  borderRadius?: number;

  /** Optional custom style */
  style?: ViewStyle;

  /** Whether to show shimmer effect */
  shimmer?: boolean;
}

/**
 * Skeleton loader component for displaying loading states
 * Uses shimmer animation to indicate loading
 * By default fills parent width. Use width prop to set fixed width.
 *
 * @example
 * <SkeletonLoader height={100} borderRadius={8} />
 * <SkeletonLoader height={20} width={200} borderRadius={4} />
 */
export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  height,
  width,
  borderRadius = BORDER_RADIUS.md,
  style,
  shimmer = true,
}) => {
  const COLORS = useColors();
  const animationValue = useSharedValue(0);

  React.useEffect(() => {
    if (shimmer) {
      animationValue.value = withRepeat(
        withTiming(1, {
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true
      );
    }
  }, [shimmer, animationValue]);

  const animatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      animationValue.value,
      [0, 1],
      [0.3, 0.7],
      'clamp'
    );

    return {
      opacity: shimmer ? opacity : 1,
    };
  });

  const containerStyle: ViewStyle = {
    marginBottom: SPACING[3],
  };

  if (width) {
    containerStyle.width = width as ViewStyle['width'];
  } else {
    containerStyle.flex = 1;
  }

  return (
    <View style={[containerStyle, style]}>
      <Animated.View
        style={[
          {
            height,
            borderRadius,
            backgroundColor: COLORS.gray[200],
            width: '100%',
          } as ViewStyle,
          animatedStyle,
        ]}
      />
    </View>
  );
};

/**
 * Skeleton for loading product cards
 */
interface ProductCardSkeletonProps {
  count?: number;
}

export const ProductCardSkeleton: React.FC<ProductCardSkeletonProps> = ({
  count = 1,
}) => {
  return (
    <View>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i}>
          <SkeletonLoader height={200} borderRadius={BORDER_RADIUS.lg} />
          <SkeletonLoader height={20} style={{ marginTop: SPACING[2] }} />
          <SkeletonLoader height={16} width={120} style={{ marginTop: SPACING[1] }} />
        </View>
      ))}
    </View>
  );
};

/**
 * Skeleton for loading text/list items
 */
export const TextSkeletonLoader: React.FC<{ count?: number; widths?: number[] }> = ({
  count = 3,
  widths = [280, 260, 280],
}) => {
  return (
    <View>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i}>
          {widths.map((w, j) => (
            <SkeletonLoader
              key={j}
              width={w}
              height={16}
              style={{
                marginBottom: j < widths.length - 1 ? SPACING[2] : SPACING[4],
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
};

/**
 * Skeleton for loading list of items
 */
export const ListItemSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => {
  return (
    <View>
      {Array.from({ length: count }).map((_, i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            gap: SPACING[3],
            marginBottom: SPACING[4],
          }}
        >
          {/* Avatar */}
          <SkeletonLoader
            width={40}
            height={40}
            borderRadius={BORDER_RADIUS.full}
          />

          {/* Text lines */}
          <View style={{ flex: 1 }}>
            <SkeletonLoader height={16} />
            <SkeletonLoader
              height={12}
              width={160}
              style={{ marginTop: SPACING[2] }}
            />
          </View>
        </View>
      ))}
    </View>
  );
};
