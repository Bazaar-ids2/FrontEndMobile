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
	};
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
	productName: string;
	quantity: number;
	unitPrice: number;
	image?: string | null;
}

export interface OrderCreateDTO {
	buyerId: number;
	buyerName: string;
	deliveryAddress: string;
	items: OrderItemApi[];
	couponCode?: string;
	discountPercentage?: number;
}

export interface OrderUpdateStatusDTO {
	status: OrderApiStatus;
	trackingCode?: string;
	userId?: number;
}

export interface OrderApi {
	id: number;
	buyerId: number;
	buyerName: string;
	deliveryAddress: string;
	items: OrderItemApi[];
	status: OrderApiStatus;
	couponCode?: string;
	discountPercentage?: number;
	trackingCode?: string;
	createdAt?: string;
	updatedAt?: string;
}

export interface VoucherApi {
	id: number;
	code: string;
	discountPercentage: number;
	expirationDate: string; // ISO 8601 date
	active: boolean; // CA 3: Desactivar cupón
	sellerId: number;
	createdAt?: string;
	updatedAt?: string;
}

export interface VoucherCreateDTO {
	code: string;
	discountPercentage: number;
	expirationDate: string;
}

export interface VoucherUpdateDTO {
	code?: string;
	discountPercentage?: number;
	expirationDate?: string;
	active?: boolean; // Toggle activo/inactivo
}
