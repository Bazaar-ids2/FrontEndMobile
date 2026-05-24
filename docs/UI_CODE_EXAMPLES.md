# 🎯 Ejemplos de Código: Mejoras Específicas

## 1. CREAR PALETA DE COLORES CENTRALIZADA

**Archivo:** `src/constants/colors.ts`

```typescript
export const COLORS = {
  // Primary Brand
  primary: '#c2410c',
  primaryLight: '#ea580c',
  primaryDark: '#7c2d0f',
  primaryContainer: '#fef3c7',
  onPrimary: '#ffffff',

  // Status Colors
  success: '#16a34a',
  successLight: '#86efac',
  error: '#dc2626',
  errorLight: '#fca5a5',
  warning: '#f97316',
  warningLight: '#fed7aa',
  info: '#0369a1',
  infoLight: '#7dd3fc',

  // Neutral
  white: '#ffffff',
  black: '#000000',
  gray: {
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827',
  },

  // Semantic
  surface: '#ffffff',
  surfaceVariant: '#f3f4f6',
  outline: '#d1d5db',
  outlineVariant: '#e5e7eb',
  scrim: 'rgba(0, 0, 0, 0.32)',
  inverseSurface: '#1f2937',
  inverseOnSurface: '#f3f4f6',
} as const;

export const SHADOWS = {
  sm: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  md: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  lg: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  xl: {
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 12,
  },
} as const;

export const BORDER_RADIUS = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const SPACING = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
} as const;
```

---

## 2. COMPONENTE BUTTON MEJORADO

**Archivo:** `src/components/Button.tsx`

```typescript
import React from 'react';
import {
  TouchableOpacityProps,
  StyleSheet,
  Text,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { AnimatedPressable } from './AnimatedPressable';
import { COLORS, BORDER_RADIUS, SPACING, SHADOWS } from '@/constants/colors';
import { Ionicons } from '@expo/vector-icons';

export interface ButtonProps extends TouchableOpacityProps {
  variant?: 'solid' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'success' | 'error' | 'warning' | 'info';
  text: string;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'left' | 'right';
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantStyles: Record<ButtonProps['variant']!, { bg: string; text: string; border: string }> = {
  solid: {
    bg: COLORS.primary,
    text: COLORS.onPrimary,
    border: 'transparent',
  },
  outline: {
    bg: 'transparent',
    text: COLORS.primary,
    border: COLORS.primary,
  },
  ghost: {
    bg: 'transparent',
    text: COLORS.primary,
    border: 'transparent',
  },
};

const sizeStyles: Record<ButtonProps['size']!, { padding: number; fontSize: number }> = {
  sm: { padding: SPACING[2], fontSize: 12 },
  md: { padding: SPACING[3], fontSize: 14 },
  lg: { padding: SPACING[4], fontSize: 16 },
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'solid',
  size = 'md',
  color = 'primary',
  text,
  loading = false,
  disabled = false,
  fullWidth = false,
  icon,
  iconPosition = 'left',
  leftIcon,
  rightIcon,
  style,
  ...props
}) => {
  const scale = useSharedValue(1);
  const variantStyle = variantStyles[variant];
  const sizeStyle = sizeStyles[size];

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const buttonStyle: ViewStyle = {
    paddingHorizontal: sizeStyle.padding * 1.5,
    paddingVertical: sizeStyle.padding,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: disabled ? COLORS.gray[300] : variantStyle.bg,
    borderWidth: variant === 'outline' ? 2 : 0,
    borderColor: variantStyle.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING[2],
    ...(variant === 'solid' && !disabled && SHADOWS.md),
    width: fullWidth ? '100%' : 'auto',
  };

  const textStyle: TextStyle = {
    color: disabled ? COLORS.gray[600] : variantStyle.text,
    fontSize: sizeStyle.fontSize,
    fontWeight: '600',
  };

  return (
    <Animated.View style={[animatedStyle, style]}>
      <AnimatedPressable
        style={buttonStyle}
        disabled={disabled || loading}
        onPressIn={() => {
          scale.value = withSpring(0.95, { damping: 20, stiffness: 300 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 15, stiffness: 200 });
        }}
        {...props}
      >
        {(icon && iconPosition === 'left') && (
          <Ionicons name={icon} size={sizeStyle.fontSize + 4} color={textStyle.color} />
        )}
        {leftIcon}

        {loading ? (
          <ActivityIndicator size="small" color={textStyle.color} />
        ) : (
          <Text style={textStyle}>{text}</Text>
        )}

        {(icon && iconPosition === 'right') && (
          <Ionicons name={icon} size={sizeStyle.fontSize + 4} color={textStyle.color} />
        )}
        {rightIcon}
      </AnimatedPressable>
    </Animated.View>
  );
};
```

---

## 3. COMPONENTE TEXTINPUT MEJORADO

**Archivo:** `src/components/TextInput.tsx`

```typescript
import React, { useState } from 'react';
import {
  TextInput as RNTextInput,
  TextInputProps,
  View,
  Text,
  ViewStyle,
  TouchableOpacity,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing as ReanimatedEasing,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, BORDER_RADIUS, SPACING } from '@/constants/colors';

interface TextInputProps extends TextInputProps {
  label?: string;
  error?: string | boolean;
  helperText?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
  variant?: 'default' | 'filled' | 'outlined';
}

export const TextInput: React.FC<TextInputProps> = ({
  label,
  error,
  helperText,
  icon,
  rightIcon,
  onRightIconPress,
  variant = 'outlined',
  value,
  onFocus,
  onBlur,
  ...props
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const borderColorValue = useSharedValue(0);
  const labelScaleValue = useSharedValue(0);

  const handleFocus = (e: any) => {
    setIsFocused(true);
    borderColorValue.value = withTiming(1, {
      duration: 200,
      easing: ReanimatedEasing.ease,
    });
    labelScaleValue.value = withTiming(1, { duration: 200 });
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    if (!value) {
      setIsFocused(false);
      borderColorValue.value = withTiming(0, { duration: 200 });
      labelScaleValue.value = withTiming(0, { duration: 200 });
    }
    onBlur?.(e);
  };

  const animatedBorderStyle = useAnimatedStyle(() => ({
    borderColor: borderColorValue.value
      ? COLORS.primary
      : error
        ? COLORS.error
        : COLORS.outline,
  }));

  const containerStyle: ViewStyle = {
    marginBottom: SPACING[4],
  };

  const inputContainerStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: error ? COLORS.error : COLORS.outline,
    backgroundColor: variant === 'filled' ? COLORS.gray[100] : COLORS.white,
    paddingHorizontal: SPACING[3],
    paddingVertical: SPACING[2],
    gap: SPACING[2],
  };

  return (
    <View style={containerStyle}>
      {label && (
        <Text
          style={{
            fontSize: 12,
            fontWeight: '600',
            color: error ? COLORS.error : isFocused ? COLORS.primary : COLORS.gray[700],
            marginBottom: SPACING[1],
          }}
        >
          {label}
          {props.required && <Text style={{ color: COLORS.error }}> *</Text>}
        </Text>
      )}

      <Animated.View style={[inputContainerStyle, animatedBorderStyle]}>
        {icon && (
          <Ionicons
            name={icon}
            size={18}
            color={isFocused ? COLORS.primary : COLORS.gray[500]}
          />
        )}

        <RNTextInput
          {...props}
          value={value}
          onFocus={handleFocus}
          onBlur={handleBlur}
          secureTextEntry={props.secureTextEntry && !isPasswordVisible}
          style={{
            flex: 1,
            color: COLORS.gray[900],
            fontSize: 14,
            padding: 0,
          }}
          placeholderTextColor={COLORS.gray[400]}
        />

        {props.secureTextEntry && (
          <TouchableOpacity
            onPress={() => setIsPasswordVisible(!isPasswordVisible)}
          >
            <Ionicons
              name={isPasswordVisible ? 'eye-outline' : 'eye-off-outline'}
              size={18}
              color={COLORS.gray[500]}
            />
          </TouchableOpacity>
        )}

        {rightIcon && !props.secureTextEntry && (
          <TouchableOpacity onPress={onRightIconPress}>
            <Ionicons
              name={rightIcon}
              size={18}
              color={error ? COLORS.error : COLORS.gray[500]}
            />
          </TouchableOpacity>
        )}
      </Animated.View>

      {error && typeof error === 'string' && (
        <Text
          style={{
            fontSize: 12,
            color: COLORS.error,
            marginTop: SPACING[1],
            fontWeight: '500',
          }}
        >
          {error}
        </Text>
      )}

      {helperText && !error && (
        <Text
          style={{
            fontSize: 12,
            color: COLORS.gray[500],
            marginTop: SPACING[1],
          }}
        >
          {helperText}
        </Text>
      )}
    </View>
  );
};
```

---

## 4. ANIMACIÓN DE SHAKE PARA ERRORES

**Archivo:** `src/utils/animations.ts`

```typescript
import { useSharedValue, withSequence, withTiming, Easing } from 'react-native-reanimated';

export const useShakeAnimation = () => {
  const shakeX = useSharedValue(0);

  const triggerShake = () => {
    shakeX.value = withSequence(
      withTiming(-10, { duration: 50, easing: Easing.bezier(0.45, 0.1, 0.55, 0.9) }),
      withTiming(10, { duration: 50, easing: Easing.bezier(0.45, 0.1, 0.55, 0.9) }),
      withTiming(-10, { duration: 50, easing: Easing.bezier(0.45, 0.1, 0.55, 0.9) }),
      withTiming(0, { duration: 50 })
    );
  };

  return { shakeX, triggerShake };
};

// En componentes:
const { shakeX, triggerShake } = useShakeAnimation();

const shakeStyle = useAnimatedStyle(() => ({
  transform: [{ translateX: shakeX.value }],
}));

// Triggear al detectar error:
if (error) {
  triggerShake();
}

return <Animated.View style={shakeStyle}>{/* contenido */}</Animated.View>;
```

---

## 5. SKELETON LOADER

**Archivo:** `src/components/SkeletonLoader.tsx`

```typescript
import React from 'react';
import { View, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';
import { COLORS, BORDER_RADIUS, SPACING } from '@/constants/colors';

interface SkeletonLoaderProps {
  width?: number | string;
  height: number;
  borderRadius?: number;
  style?: ViewStyle;
  shimmer?: boolean;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  width = '100%',
  height,
  borderRadius = BORDER_RADIUS.md,
  style,
  shimmer = true,
}) => {
  const animationValue = useSharedValue(0);

  React.useEffect(() => {
    if (shimmer) {
      animationValue.value = withRepeat(
        withTiming(1, {
          duration: 1000,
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
      Extrapolate.CLAMP
    );

    return {
      opacity: shimmer ? opacity : undefined,
    };
  });

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: COLORS.gray[200],
          marginBottom: SPACING[3],
        },
        animatedStyle,
        style,
      ]}
    />
  );
};

// Uso:
export const ProductCardSkeleton = () => (
  <View>
    <SkeletonLoader height={200} borderRadius={BORDER_RADIUS.lg} />
    <SkeletonLoader height={20} width="80%" style={{ marginTop: SPACING[2] }} />
    <SkeletonLoader height={16} width="60%" style={{ marginTop: SPACING[1] }} />
  </View>
);
```

---

## 6. EMPTY STATE COMPONENT

**Archivo:** `src/components/EmptyState.tsx`

```typescript
import React from 'react';
import { View, Text, ViewStyle, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Button } from './Button';
import { COLORS, SPACING, BORDER_RADIUS } from '@/constants/colors';

interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  description?: string;
  action?: {
    label: string;
    onPress: () => void;
  };
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'search-outline',
  title,
  description,
  action,
}) => {
  return (
    <Animated.View
      entering={FadeInUp.duration(400).delay(100)}
      style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: SPACING[6],
      }}
    >
      <View
        style={{
          width: 80,
          height: 80,
          borderRadius: BORDER_RADIUS.full,
          backgroundColor: COLORS.gray[100],
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: SPACING[4],
        }}
      >
        <Ionicons name={icon} size={40} color={COLORS.gray[400]} />
      </View>

      <Text
        style={{
          fontSize: 18,
          fontWeight: '600',
          color: COLORS.gray[900],
          marginBottom: SPACING[2],
          textAlign: 'center',
        }}
      >
        {title}
      </Text>

      {description && (
        <Text
          style={{
            fontSize: 14,
            color: COLORS.gray[600],
            marginBottom: SPACING[4],
            textAlign: 'center',
            lineHeight: 20,
          }}
        >
          {description}
        </Text>
      )}

      {action && (
        <Button
          text={action.label}
          onPress={action.onPress}
          variant="solid"
          size="md"
        />
      )}
    </Animated.View>
  );
};
```

---

## 7. MEJORAR ALERTS CON TOAST

**Modificar:** `src/context/AppAlertContext.tsx` para agregar toast notifications:

```typescript
// Agregar nuevo tipo de alert
type AlertType = "success" | "error" | "warning" | "info" | "toast";

interface AlertConfig {
  type: AlertType;
  title: string;
  message?: string;
  buttons?: AlertButton[];
  autoDismissMs?: number;
  position?: "top" | "bottom"; // Para toasts
  showIcon?: boolean;
}

// Toast aparece abajo, modales en el centro
// Los toasts salen automáticamente sin botones
```

---

## 8. MEJORAR TRANSICIONES DE SCREENS

**En cada screen (LoginScreen, RegisterScreen, etc):**

```typescript
import Animated, {
  FadeInDown,
  FadeInUp,
  FadeOutDown,
  FadeOutUp,
  SlideInRight,
  SlideOutLeft,
  ZoomIn,
} from 'react-native-reanimated';

return (
  <Animated.View
    entering={SlideInRight}
    exiting={SlideOutLeft}
    style={{ flex: 1 }}
  >
    {/* Contenido del screen */}
  </Animated.View>
);

// Para elementos dentro:
<Animated.View entering={FadeInDown.delay(200).duration(400)}>
  {/* Form inputs */}
</Animated.View>
```

---

## 9. CARD COMPONENT

**Archivo:** `src/components/Card.tsx`

```typescript
import React from 'react';
import { View, ViewStyle } from 'react-native';
import { COLORS, SHADOWS, BORDER_RADIUS, SPACING } from '@/constants/colors';

interface CardProps {
  children: React.ReactNode;
  variant?: 'elevated' | 'filled' | 'outlined';
  pressable?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'elevated',
  pressable = false,
  onPress,
  style,
}) => {
  const cardStyle: ViewStyle = {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING[4],
    backgroundColor:
      variant === 'filled' ? COLORS.gray[100] : COLORS.white,
    borderWidth: variant === 'outlined' ? 1 : 0,
    borderColor: variant === 'outlined' ? COLORS.outline : 'transparent',
    ...(variant === 'elevated' && SHADOWS.md),
  };

  if (pressable) {
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onPress}
        style={[cardStyle, style]}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
};
```

---

Este documento proporciona ejemplos listos para copiar/adaptar. La siguiente fase sería implementar estos componentes y reemplazar los estilos existentes.
