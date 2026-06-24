import React, { useEffect } from 'react';
import { View, Text, ViewStyle } from 'react-native';
import Animated, {
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { Button } from './Button';
import { ScreenLoader } from './ScreenLoader';
import { BORDER_RADIUS } from '@/constants/colors';
import { useColors } from '@context/ThemeContext';
import { SPACING } from '@/constants/spacing';
import { FONT_SIZES, FONT_WEIGHTS } from '@/constants/typography';

interface EmptyStateProps {
  /** Icon to display */
  icon?: keyof typeof Ionicons.glyphMap;

  /** Main title text */
  title: string;

  /** Subtitle/description text */
  description?: string;

  /** Optional action button config */
  action?: {
    label: string;
    onPress: () => void;
  };

  /** Secondary action button */
  secondaryAction?: {
    label: string;
    onPress: () => void;
  };

  /** Custom container style */
  style?: ViewStyle;
}

/**
 * Empty state component for displaying no results, empty carts, etc
 * Shows icon, title, description, and optional action buttons
 *
 * @example
 * <EmptyState
 *   icon="cart-outline"
 *   title="Tu carrito está vacío"
 *   description="Explora productos para empezar a comprar"
 *   action={{ label: "Explorar", onPress: handleExplore }}
 * />
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'search-outline',
  title,
  description,
  action,
  secondaryAction,
  style,
}) => {
  const COLORS = useColors();
  const iconScale = useSharedValue(0.6);

  useEffect(() => {
    iconScale.value = withDelay(180, withSpring(1, { damping: 9, stiffness: 170 }));
  }, [iconScale]);

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  return (
    <Animated.View
      entering={FadeInUp.duration(400).delay(100)}
      style={[
        {
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: SPACING[6],
          paddingVertical: SPACING[8],
        },
        style,
      ]}
    >
      {/* Icon Circle */}
      <Animated.View
        style={[
          {
            width: 80,
            height: 80,
            borderRadius: BORDER_RADIUS.full,
            backgroundColor: COLORS.gray[100],
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: SPACING[6],
          },
          iconAnimStyle,
        ]}
      >
        <Ionicons name={icon} size={40} color={COLORS.gray[400]} />
      </Animated.View>

      {/* Title */}
      <Text
        style={{
          fontSize: FONT_SIZES.xl,
          fontWeight: FONT_WEIGHTS.semibold,
          color: COLORS.gray[900],
          marginBottom: SPACING[3],
          textAlign: 'center',
        }}
      >
        {title}
      </Text>

      {/* Description */}
      {description && (
        <Text
          style={{
            fontSize: FONT_SIZES.base,
            color: COLORS.gray[600],
            marginBottom: SPACING[6],
            textAlign: 'center',
            lineHeight: 22,
          }}
        >
          {description}
        </Text>
      )}

      {/* Action buttons */}
      {(action || secondaryAction) && (
        <View style={{ width: '100%', gap: SPACING[3] }}>
          {action && (
            <Button
              text={action.label}
              onPress={action.onPress}
              variant="solid"
              size="md"
              fullWidth
              color="primary"
            />
          )}

          {secondaryAction && (
            <Button
              text={secondaryAction.label}
              onPress={secondaryAction.onPress}
              variant="outline"
              size="md"
              fullWidth
              color="primary"
            />
          )}
        </View>
      )}
    </Animated.View>
  );
};

/**
 * Error state - when something goes wrong
 */
interface ErrorStateProps {
  /** Error title */
  title?: string;

  /** Error message/description */
  message: string;

  /** Retry action */
  onRetry?: () => void;

  /** Custom style */
  style?: ViewStyle;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Oops! Algo salió mal',
  message,
  onRetry,
  style,
}) => {
  return (
    <EmptyState
      icon="alert-circle-outline"
      title={title}
      description={message}
      action={
        onRetry
          ? { label: 'Reintentar', onPress: onRetry }
          : undefined
      }
      style={style}
    />
  );
};

/**
 * Loading state - shows what type of content is loading
 */
interface LoadingStateProps {
  /** Loading message */
  message?: string;

  /** Custom style */
  style?: ViewStyle;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Cargando...',
  style,
}) => {
  return (
    <ScreenLoader
      title={message}
      style={style}
    />
  );
};

/**
 * No internet state
 */
interface NoInternetStateProps {
  /** Retry action */
  onRetry?: () => void;

  /** Custom style */
  style?: ViewStyle;
}

export const NoInternetState: React.FC<NoInternetStateProps> = ({
  onRetry,
  style,
}) => {
  return (
    <ErrorState
      title="Sin conexión"
      message="No podemos conectarnos a internet. Revisá tu red e intentá de nuevo."
      onRetry={onRetry}
      style={style}
    />
  );
};
