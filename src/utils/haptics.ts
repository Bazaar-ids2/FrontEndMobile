import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Thin, fail-safe wrapper around expo-haptics.
 *
 * - No-ops on web (and anywhere the native module isn't available) so call
 *   sites never need to guard.
 * - Every call is fire-and-forget; errors are swallowed (haptics are a nicety,
 *   never critical to the flow).
 *
 * Usage: `import { haptics } from '@utils/haptics'; haptics.success();`
 *
 * NOTE: requires `expo-haptics` to be installed (`npx expo install expo-haptics`)
 * and a dev-client rebuild, since it's a native module.
 */
const supported = Platform.OS === 'ios' || Platform.OS === 'android';

const run = (fn: () => Promise<unknown>) => {
  if (!supported) {
    return;
  }
  try {
    fn().catch(() => {});
  } catch {
    // ignore — haptics must never break interaction
  }
};

export const haptics = {
  /** Subtle tick — for steppers, toggles, minor selections. */
  selection: () => run(() => Haptics.selectionAsync()),
  /** Light impact — light confirmations, small taps. */
  light: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Medium impact — removals, more substantial actions. */
  medium: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  /** Success notification — completed actions (add to cart, saved). */
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** Warning notification. */
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
  /** Error notification — failures. */
  error: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};
