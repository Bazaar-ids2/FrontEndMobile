import React, {
	createContext,
	useContext,
	useState,
	useCallback,
	useRef,
} from "react";
import {
	View,
	Text,
	TouchableOpacity,
	StyleSheet,
	Dimensions,
	Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@context/ThemeContext";
import { AppColors } from "@constants/colors";
import { haptics } from "@utils/haptics";
import Animated, {
	useSharedValue,
	useAnimatedStyle,
	withTiming,
	withSequence,
	Easing,
} from "react-native-reanimated";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// --- Types ---

type AlertType = "success" | "error" | "warning" | "info";

interface AlertButton {
	text: string;
	style?: "default" | "cancel" | "destructive";
	onPress?: () => void;
}

interface AlertConfig {
	type: AlertType;
	title: string;
	message?: string;
	buttons?: AlertButton[];
	/** Auto-dismiss after ms (only if no buttons or single button). Default 3000. */
	autoDismissMs?: number;
}

interface AppAlertContextType {
	showAlert: (config: AlertConfig) => void;
}

const AppAlertContext = createContext<AppAlertContextType | undefined>(
	undefined
);

// --- Icon + color config ---

const ALERT_THEME: Record<
	AlertType,
	{
		icon: keyof typeof Ionicons.glyphMap;
		iconColor: string;
		accentColor: string;
	}
> = {
	success: {
		icon: "checkmark-circle",
		iconColor: "#ffffff",
		accentColor: "#16a34a",
	},
	error: {
		icon: "close-circle",
		iconColor: "#ffffff",
		accentColor: "#dc2626",
	},
	warning: {
		icon: "warning",
		iconColor: "#ffffff",
		accentColor: "#c2410c",
	},
	info: {
		icon: "information-circle",
		iconColor: "#ffffff",
		accentColor: "#0369a1",
	},
};

// --- Provider ---

export const AppAlertProvider: React.FC<{ children: React.ReactNode }> = ({
	children,
}) => {
	const COLORS = useColors();
	const styles = makeStyles(COLORS);
	const [visible, setVisible] = useState(false);
	const [config, setConfig] = useState<AlertConfig | null>(null);
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	// Animations
	const backdropOpacity = useSharedValue(0);
	const cardScale = useSharedValue(0.85);
	const cardOpacity = useSharedValue(0);
	const iconScale = useSharedValue(0);

	const dismiss = useCallback(() => {
		backdropOpacity.value = withTiming(0, { duration: 150 });
		cardOpacity.value = withTiming(0, { duration: 100 });
		cardScale.value = withTiming(0.95, { duration: 150 });
		iconScale.value = withTiming(0.8, { duration: 100 });

		setTimeout(() => {
			setVisible(false);
			setConfig(null);
		}, 150);
	}, [backdropOpacity, cardOpacity, cardScale, iconScale]);

	const showAlert = useCallback(
		(newConfig: AlertConfig) => {
			if (timerRef.current) clearTimeout(timerRef.current);

			// Tactile feedback matched to the alert's tone.
			if (newConfig.type === "success") haptics.success();
			else if (newConfig.type === "error") haptics.error();
			else if (newConfig.type === "warning") haptics.warning();
			else haptics.light();

			setConfig(newConfig);
			setVisible(true);

			// Animate in
			backdropOpacity.value = withTiming(1, { duration: 150 });
			cardOpacity.value = withTiming(1, { duration: 150 });
			cardScale.value = withTiming(1, {
				duration: 150,
				easing: Easing.out(Easing.ease),
			});
			iconScale.value = withSequence(
				withTiming(0, { duration: 0 }),
				withTiming(1, { duration: 200, easing: Easing.out(Easing.back(1.2)) })
			);

			// Auto dismiss for alerts with 0 or 1 button
			const buttons = newConfig.buttons ?? [];
			if (buttons.length <= 1) {
				const delay = newConfig.autoDismissMs ?? 3000;
				timerRef.current = setTimeout(() => {
					if (buttons.length === 1 && buttons[0].onPress) {
						buttons[0].onPress();
					}
					dismiss();
				}, delay);
			}
		},
		[backdropOpacity, cardOpacity, cardScale, iconScale, dismiss]
	);

	const handleButtonPress = useCallback(
		(button: AlertButton) => {
			if (timerRef.current) clearTimeout(timerRef.current);
			dismiss();
			// Call onPress after dismiss animation
			if (button.onPress) {
				setTimeout(button.onPress, 250);
			}
		},
		[dismiss]
	);

	const backdropStyle = useAnimatedStyle(() => ({
		opacity: backdropOpacity.value,
	}));

	const cardStyle = useAnimatedStyle(() => ({
		opacity: cardOpacity.value,
		transform: [{ scale: cardScale.value }],
	}));

	const iconAnimStyle = useAnimatedStyle(() => ({
		transform: [{ scale: iconScale.value }],
	}));

	const theme = config ? ALERT_THEME[config.type] : ALERT_THEME.info;
	const buttons = config?.buttons ?? [];

	return (
		<AppAlertContext.Provider value={{ showAlert }}>
			{children}
			<Modal
				visible={visible}
				transparent
				animationType="none"
				onRequestClose={() => {
					if (timerRef.current) clearTimeout(timerRef.current);
					dismiss();
				}}
				statusBarTranslucent
			>
				<Animated.View style={[styles.overlay, backdropStyle]}>
					<TouchableOpacity
						style={styles.overlayTouchable}
						activeOpacity={1}
						onPress={() => {
							if (buttons.length <= 1) {
								if (timerRef.current) clearTimeout(timerRef.current);
								if (buttons[0]?.onPress) buttons[0].onPress();
								dismiss();
							}
						}}
					>
						<Animated.View
							style={[styles.card, cardStyle]}
						>
							{/* Colored accent top strip */}
							<View
								style={[
									styles.accentStrip,
									{ backgroundColor: theme.accentColor },
								]}
							/>

							{/* Close button */}
							<TouchableOpacity
								style={styles.closeButton}
								onPress={() => {
									if (timerRef.current) clearTimeout(timerRef.current);
									dismiss();
								}}
								activeOpacity={0.7}
							>
								<Ionicons name="close" size={20} color={theme.accentColor} />
							</TouchableOpacity>

							{/* Icon circle */}
							<Animated.View
								style={[
									styles.iconCircle,
									{ backgroundColor: theme.accentColor },
									iconAnimStyle,
								]}
							>
								<Ionicons name={theme.icon} size={32} color="#ffffff" />
							</Animated.View>

							{/* Title */}
							<Text style={[styles.title, { color: theme.accentColor }]}>
								{config?.title}
							</Text>

							{/* Message */}
							{config?.message ? (
								<Text style={styles.message}>{config.message}</Text>
							) : null}

							{/* Buttons */}
							{buttons.length > 0 && (
								<View style={styles.buttonRow}>
									{buttons.map((btn, idx) => {
										const isCancel = btn.style === "cancel";
										const isDestructive = btn.style === "destructive";
										return (
											<TouchableOpacity
												key={idx}
												activeOpacity={0.8}
												style={[
													styles.button,
													isCancel && [
														styles.buttonCancel,
														{ borderColor: theme.accentColor },
													],
													!isCancel && {
														backgroundColor: isDestructive
															? "#dc2626"
															: theme.accentColor,
													},
												]}
												onPress={() => handleButtonPress(btn)}
											>
												<Text
													style={[
														styles.buttonText,
														isCancel && {
															color: theme.accentColor,
														},
													]}
												>
													{btn.text}
												</Text>
											</TouchableOpacity>
										);
									})}
								</View>
							)}

							{/* Auto-dismiss indicator for no-button alerts */}
							{buttons.length === 0 && (
								<View style={[styles.progressBar, { backgroundColor: theme.accentColor + "33" }]}>
									<View style={[styles.progressFill, { backgroundColor: theme.accentColor }]} />
								</View>
							)}
						</Animated.View>
					</TouchableOpacity>
				</Animated.View>
			</Modal>
		</AppAlertContext.Provider>
	);
};

export const useAppAlert = () => {
	const context = useContext(AppAlertContext);
	if (!context) {
		throw new Error("useAppAlert must be used within AppAlertProvider");
	}
	return context;
};

// --- Styles ---

const makeStyles = (COLORS: AppColors) => StyleSheet.create({
	overlay: {
		flex: 1,
		backgroundColor: "rgba(0, 0, 0, 0.4)",
		justifyContent: "center",
		alignItems: "center",
	},
	overlayTouchable: {
		flex: 1,
		width: "100%",
		justifyContent: "center",
		alignItems: "center",
		paddingHorizontal: 28,
	},
	card: {
		width: SCREEN_WIDTH - 56,
		maxWidth: 360,
		borderRadius: 20,
		overflow: "hidden",
		backgroundColor: COLORS.surface,
		paddingHorizontal: 24,
		paddingTop: 36,
		paddingBottom: 24,
		alignItems: "center",
		shadowColor: "#000",
		shadowOffset: { width: 0, height: 12 },
		shadowOpacity: 0.18,
		shadowRadius: 28,
		elevation: 14,
		position: "relative",
	},
	accentStrip: {
		position: "absolute",
		top: 0,
		left: 0,
		right: 0,
		height: 6,
	},
	closeButton: {
		position: "absolute",
		top: 14,
		right: 14,
		width: 32,
		height: 32,
		borderRadius: 16,
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: COLORS.gray[100],
	},
	iconCircle: {
		width: 60,
		height: 60,
		borderRadius: 30,
		alignItems: "center",
		justifyContent: "center",
		marginBottom: 16,
		shadowColor: "#000",
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.15,
		shadowRadius: 6,
		elevation: 4,
	},
	title: {
		fontSize: 18,
		fontWeight: "700",
		textAlign: "center",
		lineHeight: 24,
		marginBottom: 6,
	},
	message: {
		fontSize: 14,
		fontWeight: "400",
		color: COLORS.textSecondary,
		textAlign: "center",
		lineHeight: 20,
		marginBottom: 8,
		paddingHorizontal: 4,
	},
	buttonRow: {
		flexDirection: "row",
		gap: 10,
		marginTop: 16,
		width: "100%",
	},
	button: {
		flex: 1,
		height: 46,
		borderRadius: 12,
		alignItems: "center",
		justifyContent: "center",
	},
	buttonCancel: {
		backgroundColor: "transparent",
		borderWidth: 1.5,
	},
	buttonText: {
		color: "#ffffff",
		fontSize: 14,
		fontWeight: "700",
	},
	progressBar: {
		width: "60%",
		height: 3,
		borderRadius: 2,
		marginTop: 16,
		overflow: "hidden",
	},
	progressFill: {
		width: "100%",
		height: "100%",
		borderRadius: 2,
	},
});
