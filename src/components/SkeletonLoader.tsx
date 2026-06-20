import React, { useState } from 'react';
import { View, ViewStyle, LayoutChangeEvent } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { BORDER_RADIUS } from '@/constants/colors';
import { useTheme } from '@context/ThemeContext';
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
 * Skeleton loader with a premium moving-highlight shimmer.
 *
 * A soft light band sweeps across a neutral base (left → right), which reads
 * far more "alive" than a simple opacity pulse. The highlight intensity adapts
 * to the theme so it stays subtle in dark mode and crisp in light mode.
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
  const { colors: COLORS, isDark } = useTheme();
  const [boxWidth, setBoxWidth] = useState(0);
  const translateX = useSharedValue(0);

  React.useEffect(() => {
    if (!shimmer || boxWidth === 0) {
      return;
    }
    translateX.value = -boxWidth;
    translateX.value = withRepeat(
      withTiming(boxWidth, {
        duration: 1100,
        easing: Easing.inOut(Easing.ease),
      }),
      -1,
      false
    );
  }, [shimmer, boxWidth, translateX]);

  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w && w !== boxWidth) {
      setBoxWidth(w);
    }
  };

  // The sweeping highlight: brighter in light theme, whisper-subtle in dark.
  const highlight = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.55)';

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
      <View
        onLayout={onLayout}
        style={{
          height,
          borderRadius,
          backgroundColor: COLORS.gray[200],
          width: '100%',
          overflow: 'hidden',
        }}
      >
        {shimmer && boxWidth > 0 && (
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: 0,
                bottom: 0,
                width: boxWidth * 0.7,
              },
              sweepStyle,
            ]}
          >
            <LinearGradient
              colors={['transparent', highlight, 'transparent']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={{ flex: 1 }}
            />
          </Animated.View>
        )}
      </View>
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
