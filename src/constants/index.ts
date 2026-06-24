// Re-export all constants from submodules for convenience
export * from './colors';
export * from './spacing';
export * from './typography';

// API Configuration
export const API_BASE_URL = "https://gateway-yuvr.onrender.com/api";
export const API_ROOT_URL = "https://gateway-yuvr.onrender.com";

export const API_TIMEOUT_MS = 30000;

export const AUTH_TOKEN_KEY = "auth_token";
export const REFRESH_TOKEN_KEY = "refresh_token";
export const DEVICE_TOKEN_KEY = "device_token";
export const BIOMETRIC_TOKEN_KEY = "biometric_token";

export const API_ENDPOINTS = {
	products: "/products",
	productById: (id: string | number) => `/products/${id}`,
	recentProducts: "/products/recent",
	productsFilter: "/products/filter",
	productsSearchByTitle: (title: string) => `/products/title/${title}`,
	productsSearchByDescription: (description: string) => `/products/description/${description}`,
	productsBySeller: (sellerId: number) => `/products/seller/${sellerId}`,
	categories: "/category",
	productImage: (filename: string) => `/products/images/${filename}`,
	addProductImage: (productId: string | number) => `/products/${productId}/images`,
	deleteProductImage: (filename: string) => `/products/images/${filename}`,
	productState: (productId: string | number) => `/products/${productId}/state`,
	productStock: (productId: string | number, quantity: number) => `/products/${productId}/stock/${quantity}`,
	login: "/auth/login",
	googleAuth: "/auth/google",
	googleCallback: "/auth/google/callback",
	pinSetup: "/auth/pin/setup",
	pinLogin: "/auth/pin/login",
	biometricSetup: "/auth/biometric/setup",
	biometricLogin: "/auth/biometric/login",
	profile: "/users/me",
	profilePicture: "/users/me/profile-picture",
	publicProfile: (userId: number | string) => `/users/${userId}/profile`,
	register: "/users",
	forgotPassword: "/auth/" + "forgot-password",
	resetPassword: "/auth/" + "reset-password",
	cart: "/carts",
	cartItem: (productId: number) => `/carts/${productId}`,
	orders: "/orders",
	orderById: (id: number) => `/orders/${id}`,
	orderStatus: (id: number) => `/orders/${id}/status`,
	orderMercadoPagoPreference: (id: number) => `/orders/mercadoPago/createPreference/${id}`,
	ordersByBuyer: (buyerId: number) => `/orders/buyer/${buyerId}`,
	ordersBySeller: (sellerId: number) => `/orders/seller/${sellerId}`,
	applyVoucherToOrder: (orderId: number) => `/orders/vouchers/${orderId}`,
	vouchers: "/vouchers",
	voucherById: (id: number) => `/vouchers/${id}`,
	voucherByCode: (code: string) => `/vouchers/${code}`,
	vouchersBySeller: (sellerId: number) => `/vouchers/seller/${sellerId}`,
	refresh: "/auth/refresh",
	fcmTokens: `${API_ROOT_URL}/fcm-tokens`,
	notifications: `${API_ROOT_URL}/notifications`,
	notificationsReadAll: `${API_ROOT_URL}/notifications/read-all`,
	notificationById: (id: string) => `${API_ROOT_URL}/notifications/${id}`,
	notificationStatus: (id: string) => `${API_ROOT_URL}/notifications/${id}/status`,
	notificationsUnreadCount: `${API_ROOT_URL}/notifications/sent-count`,
} as const;
