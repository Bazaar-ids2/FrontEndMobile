import React, { useEffect } from 'react';
import { View, ViewStyle, Text, TextStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing as ReanimatedEasing,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { BORDER_RADIUS, AppColors } from '@/constants/colors';
import { useColors } from '@context/ThemeContext';
import { SPACING } from '@/constants/spacing';
import { TEXT_STYLES, FONT_SIZES, FONT_WEIGHTS } from '@/constants/typography';

interface ProgressBarProps {
  /** Current progress from 0 to 100 */
  progress: number;

  /** Show percentage text inside or next to bar */
  showLabel?: boolean;

  /** Label text above progress bar */
  label?: string;

  /** Color variant */
  color?: 'primary' | 'success' | 'error' | 'warning' | 'info';

  /** Height of the progress bar */
  height?: number;

  /** Animation duration in ms */
  duration?: number;

  /** Custom container style */
  style?: ViewStyle;
}

const getColorForVariant = (variant: string, COLORS: AppColors): string => {
  const colorMap = {
    primary: COLORS.primary,
    success: COLORS.success,
    error: COLORS.error,
    warning: COLORS.warning,
    info: COLORS.info,
  };
  return colorMap[variant as keyof typeof colorMap] || COLORS.primary;
};

/**
 * Animated progress bar component for steps, uploads, and progress indication
 * Smoothly animates between progress values
 *
 * @example
 * <ProgressBar progress={50} label="Descargando" showLabel />
 * <ProgressBar progress={75} color="success" height={6} />
 */
export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  showLabel = false,
  label,
  color = 'primary',
  height = 8,
  duration = 500,
  style,
}) => {
  const COLORS = useColors();
  const animatedProgress = useSharedValue(0);
  const progressValue = Math.max(0, Math.min(progress, 100));

  useEffect(() => {
    animatedProgress.value = withTiming(progressValue, {
      duration,
      easing: ReanimatedEasing.out(ReanimatedEasing.cubic),
    });
  }, [progressValue, duration, animatedProgress]);

  const barColor = getColorForVariant(color, COLORS);

  const animatedBarStyle = useAnimatedStyle(() => {
    const widthPercentage = interpolate(
      animatedProgress.value,
      [0, 100],
      [0, 100],
      Extrapolate.CLAMP
    );

    return {
      width: `${widthPercentage}%`,
    };
  });

  const containerStyle: ViewStyle = {
    width: '100%',
  };

  const trackStyle: ViewStyle = {
    width: '100%',
    height,
    backgroundColor: COLORS.gray[200],
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
  };

  const fillStyle: ViewStyle = {
    height: '100%',
    backgroundColor: barColor,
    borderRadius: BORDER_RADIUS.full,
  };

  const labelStyle: TextStyle = {
    ...TEXT_STYLES.labelSmall,
    color: COLORS.gray[700],
    marginBottom: SPACING[2],
  };

  const percentageStyle: TextStyle = {
    ...TEXT_STYLES.labelSmall,
    color: COLORS.gray[600],
    marginLeft: SPACING[2],
    fontWeight: FONT_WEIGHTS.semibold,
  };

  return (
    <View style={[containerStyle, style]}>
      {label && <Text style={labelStyle}>{label}</Text>}

      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={trackStyle}>
          <Animated.View style={[fillStyle, animatedBarStyle]} />
        </View>

        {showLabel && (
          <Text style={percentageStyle}>{Math.round(progressValue)}%</Text>
        )}
      </View>
    </View>
  );
};

/**
 * Step progress indicator - shows progress with numbered steps
 */
interface StepProgressProps {
  /** Current step (1-indexed) */
  currentStep: number;

  /** Total number of steps */
  totalSteps: number;

  /** Step labels */
  labels?: string[];

  /** Custom style */
  style?: ViewStyle;
}

export const StepProgress: React.FC<StepProgressProps> = ({
  currentStep,
  totalSteps,
  labels = [],
  style,
}) => {
  const COLORS = useColors();
  return (
    <View style={[{ gap: SPACING[2] }, style]}>
      {/* Step indicators */}
      <View style={{ flexDirection: 'row', gap: SPACING[2], alignItems: 'center' }}>
        {Array.from({ length: totalSteps }).map((_, index) => {
          const stepNum = index + 1;
          const isCompleted = stepNum < currentStep;
          const isActive = stepNum === currentStep;

          return (
            <View key={stepNum} style={{ flex: 1, alignItems: 'center' }}>
              {/* Indicator circle */}
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: BORDER_RADIUS.full,
                  backgroundColor: isCompleted
                    ? COLORS.success
                    : isActive
                      ? COLORS.primary
                      : COLORS.gray[200],
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: SPACING[1],
                }}
              >
                {isCompleted ? (
                  <Text style={{ color: COLORS.white, fontWeight: 'bold' }}>✓</Text>
                ) : (
                  <Text
                    style={{
                      color: isActive ? COLORS.white : COLORS.gray[500],
                      fontWeight: FONT_WEIGHTS.semibold,
                    }}
                  >
                    {stepNum}
                  </Text>
                )}
              </View>

              {/* Label */}
              {labels[index] && (
                <Text
                  style={{
                    fontSize: FONT_SIZES.xs,
                    color: isActive ? COLORS.primary : COLORS.gray[600],
                    fontWeight: isActive ? FONT_WEIGHTS.semibold : FONT_WEIGHTS.normal,
                    textAlign: 'center',
                  }}
                >
                  {labels[index]}
                </Text>
              )}
            </View>
          );
        })}
      </View>

      {/* Progress bar under steps */}
      <ProgressBar progress={(currentStep / totalSteps) * 100} height={4} />
    </View>
  );
};
