export interface ProductApi {
	id: number;
	sellerId: number;
	title: string;
	description: string;
	price: number;
	stock: number;
	categoryId: number;
	state: "NULL" | "ENABLE" | "DISABLE" | "WHITOUT_STOCK";
	pictures: string[];
	views: number;
	createdAt: string;
	updatedAt: string;
}

export interface ProductCreateDTO {
	sellerId: number;
	title: string;
	description: string;
	price: number;
	stock: number;
	categoryId: number;
}

export interface ProductUpdateDTO {
	sellerId: number;
	title: string;
	description: string;
	price: number;
	stock: number;
	categoryId: number;
	pictures: string[];
	state: "NULL" | "ENABLE" | "DISABLE" | "ADMIN_DISABLE" | "WHITOUT_STOCK";
}

export interface CategoryApi {
	id: number;
	title: string;
	description: string;
}

export interface ProductCardItem {
	id: string;
	name: string;
	price: number;
	seller: string;
	image: string | null;
	categoryId: string;
	stock?: number;
	status?: string;
	sellerId?: number;
	isSellerBlocked?: boolean;
}

export interface ProductDetailItem {
	id: string;
	name: string;
	price: number;
	stock: number;
	description: string;
	category: string;
	seller: {
		name: string;
		avatar: string | null;
		isBlocked?: boolean;
	};
	sellerId: number;
	rawState: string;
	images: string[];
}


export interface CartApiResponse {
	userId: number;
	products: Record<string, number>;
}

export interface CartItem {
	productId: number;
	name: string;
	price: number;
	quantity: number;
	stock: number;
	sellerId: number;
	image: string | null;
	categoryId: number;
	categoryName: string;
	// Optional human-friendly seller name resolved from sellerId
	sellerName?: string;
}

export type OrderApiStatus =
	| "PENDING_PAYMENT"
	| "CONFIRMED"
	| "IN_PREPARATION"
	| "SHIPPED"
	| "DELIVERED"
	| "PAYMENT_REJECTED"
	| "CANCELLED"
	| "REFUND_IN_PROGRESS"
	| "REFUND_PROCESSED";

export interface OrderItemApi {
	productId: number;
	sellerId: number;
	sellerName?: string;
	productName: string;
	quantity: number;
	unitPrice: number;
	image?: string | null;
	categoryId?: number;
	categoryName?: string;
}

export interface OrderCreateDTO {
	buyerId: number;
	buyerName: string;
	deliveryAddress: string;
	items: OrderItemApi[];
}

// Voucher applied as a separate step via POST /orders/vouchers/{orderId}
export interface ApplyVoucherToOrderDTO {
	voucherCode: string;
}

export interface OrderUpdateStatusDTO {
	status: OrderApiStatus;
	trackingCode?: string;
	userId?: number;
}

export interface OrderStatusHistoryApi {
	id: number;
	status: OrderApiStatus;
	timestamp: string;
}

export interface OrderApi {
	id: number;
	orderId?: number; // Some endpoints might return orderId instead of id
	buyerId: number;
	buyerName: string;
	deliveryAddress: string;
	items: OrderItemApi[];
	status: OrderApiStatus;
	couponCode?: string;
	discountPercentage?: number;
	trackingCode?: string;
	paymentUrl?: string; // URL for Mercado Pago Checkout Pro
	statusHistory?: OrderStatusHistoryApi[];
	createdAt?: string;
	updatedAt?: string;
}

export interface VoucherApi {
	id: number;
	code: string;
	percentage: number; // Backend returns "percentage", not "discountPercentage"
	dateExpired: string; // Backend returns "dateExpired", not "expirationDate"
	state: "ENABLE" | "DISABLE"; // Backend state field
	sellerId: number;
	createdAt?: string;
	updatedAt?: string;
}

// Internal representation with normalized field names
export interface VoucherNormalized {
	id: number;
	code: string;
	discountPercentage: number;
	expirationDate: string;
	active: boolean; // state === "ENABLE"
	sellerId: number;
	createdAt?: string;
	updatedAt?: string;
}

export interface VoucherCreateDTO {
	code: string;
	percentage: number; // Match backend field name
	dateExpired: string; // Match backend field name
	sellerId: number;
}

export interface VoucherUpdateDTO {
	code?: string;
	percentage?: number;
	dateExpired?: string;
	state?: "ENABLE" | "DISABLE";
}

export interface AuthUser {
	id: number;
	email: string;
	name: string;
	description?: string | null;
	profile_picture_url?: string | null;
	is_admin: boolean;
	is_blocked: boolean;
}

export interface OwnProfileResponse {
	id: number;
	name: string;
	email: string;
	description: string | null;
	profile_picture_url: string | null;
	is_admin: boolean;
	is_blocked: boolean;
}

export interface PublicUserResponse {
	id: number;
	name: string;
	description: string | null;
	profile_picture_url: string | null;
	is_blocked: boolean;
}

export interface UserUpdateDTO {
	name?: string | null;
	description?: string | null;
}

export interface LoginResponse {
	access_token: string;
	refresh_token?: string;
	token_type: string;
	user?: AuthUser;
}

export interface PinSetupRequest {
	pin: string;
}

export interface PinSetupResponse {
	device_token: string;
	message: string;
}

export interface PinLoginRequest {
	device_token: string;
	pin: string;
}

export interface BiometricSetupResponse {
  device_token: string;
  message: string;
}

export interface WishlistItemApi {
	id: number;
	productId: number;
	name?: string;
	price?: number;
	inStock?: boolean;
	image?: string | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface WishlistCheckResponse {
	inWishlist: boolean;
}

export type NotificationCategory = "low_stock" | "order_status_changed" | "low_stock_in_wishlist";

export interface NotificationMetadata {
	orderId?: string;
	productId?: string;
	productid?: string;
	[key: string]: unknown;
}

export type NotificationStatus = "pending" | "sent" | "read";

export interface NotificationData {
	_id: string;
	title: string;
	body: string;
	category: NotificationCategory;
	metadata: NotificationMetadata;
	status: NotificationStatus;
	createdAt?: string;
}

export interface PaginatedNotificationResponse {
	data: NotificationData[];
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}

export interface UpdateNotificationStatusDTO {
	status: NotificationStatus;
}
