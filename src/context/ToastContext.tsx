import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, SHADOWS } from '@constants/index';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  withTiming,
  runOnJS
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastConfig {
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  onPress?: () => void;
}

interface ToastContextType {
  showToast: (config: ToastConfig) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [visible, setVisible] = useState(false);
  const [config, setConfig] = useState<ToastConfig | null>(null);
  const translateY = useSharedValue(-200);
  const insets = useSafeAreaInsets();
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const hideToast = useCallback(() => {
    translateY.value = withTiming(-200, { duration: 300 }, (finished) => {
      if (finished) {
        runOnJS(setVisible)(false);
        runOnJS(setConfig)(null);
      }
    });
  }, [translateY]);

  const showToast = useCallback((newConfig: ToastConfig) => {
    if (timerRef.current) clearTimeout(timerRef.current);

    setConfig(newConfig);
    setVisible(true);
    translateY.value = -200;

    translateY.value = withSpring(0, {
      damping: 15,
      stiffness: 100,
    });

    timerRef.current = setTimeout(() => {
      hideToast();
    }, newConfig.duration || 4000);
  }, [hideToast, translateY]);

  const handlePress = () => {
    if (config?.onPress) {
      config.onPress();
    }
    hideToast();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const getIcon = (type: ToastType): keyof typeof Ionicons.glyphMap => {
    switch (type) {
      case 'success': return 'checkmark-circle';
      case 'error': return 'close-circle';
      case 'warning': return 'warning';
      default: return 'information-circle';
    }
  };

  const getIconColor = (type: ToastType) => {
    switch (type) {
      case 'success': return COLORS.success;
      case 'error': return COLORS.error;
      case 'warning': return COLORS.warning;
      default: return COLORS.primary; // Use app primary color for notifications
    }
  };

  const getBackgroundColor = (type: ToastType) => {
    switch (type) {
      case 'success': return COLORS.successLighter;
      case 'error': return COLORS.errorLighter;
      case 'warning': return COLORS.warningLighter;
      default: return COLORS.primaryContainer; // App's primary background color (light orange)
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {visible && config && (
        <Animated.View
          style={[
            styles.container,
            { top: insets.top + SPACING[2] },
            animatedStyle
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handlePress}
            style={[
              styles.toast, 
              { 
                backgroundColor: getBackgroundColor(config.type),
                borderColor: getIconColor(config.type),
                borderWidth: 1.5,
              }
            ]}
          >
            <View style={[styles.iconContainer, { backgroundColor: COLORS.white }]}>
              <Ionicons name={getIcon(config.type)} size={24} color={getIconColor(config.type)} />
            </View>
            <View style={styles.content}>
              <Text style={[styles.title, { color: COLORS.primaryDark }]} numberOfLines={1}>{config.title}</Text>
              {config.message && (
                <Text style={[styles.message, { color: COLORS.primaryDarker }]} numberOfLines={2}>{config.message}</Text>
              )}
            </View>
            <TouchableOpacity onPress={hideToast} style={styles.closeButton}>
              <Ionicons name="close" size={20} color={COLORS.primaryDark} />
            </TouchableOpacity>
          </TouchableOpacity>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: SPACING[4],
    right: SPACING[4],
    zIndex: 9999,
  },
  toast: {
    backgroundColor: COLORS.white,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING[3],
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.lg,
    borderWidth: 1,
    borderColor: COLORS.gray[150],
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING[3],
  },
  content: {
    flex: 1,
    marginRight: SPACING[2],
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  message: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeButton: {
    padding: 4,
  },
});
