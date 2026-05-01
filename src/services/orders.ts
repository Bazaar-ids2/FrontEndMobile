import { API_ENDPOINTS } from "@constants/index";
import { apiClient } from "@services/api";
import type {
	OrderApi,
	OrderApiStatus,
	OrderCreateDTO,
	OrderUpdateStatusDTO,
	ApplyVoucherToOrderDTO,
} from "@/types";

// The orders API uses X-User-Id as an HTTP header for authorization on status updates.

/**
 * Creates a new order.
 */
export const createOrder = async (data: OrderCreateDTO): Promise<OrderApi> => {
	const response = await apiClient.post<OrderApi>(API_ENDPOINTS.orders, data);
	return response.data;
};

/**
 * Applies a voucher to an existing order.
 * Uses POST /orders/vouchers/{orderId} as per the backend contract.
 */
export const applyVoucherToOrder = async (
	orderId: number,
	data: ApplyVoucherToOrderDTO
): Promise<OrderApi> => {
	const response = await apiClient.post<OrderApi>(
		API_ENDPOINTS.applyVoucherToOrder(orderId),
		data
	);
	return response.data;
};

/**
 * Fetches a single order by its ID.
 */
export const getOrderById = async (orderId: number): Promise<OrderApi> => {
	const response = await apiClient.get<OrderApi>(
		API_ENDPOINTS.orderById(orderId)
	);
	return response.data;
};

/**
 * Fetches all orders for a buyer, optionally filtered by status.
 */
export const getOrdersByBuyer = async (
	buyerId: number,
	status?: OrderApiStatus
): Promise<OrderApi[]> => {
	const response = await apiClient.get<OrderApi[]>(
		API_ENDPOINTS.ordersByBuyer(buyerId),
		{ params: status ? { status } : undefined }
	);
	return response.data;
};

/**
 * Fetches all orders for a seller, optionally filtered by status.
 */
export const getOrdersBySeller = async (
	sellerId: number,
	status?: OrderApiStatus
): Promise<OrderApi[]> => {
	const response = await apiClient.get<OrderApi[]>(
		API_ENDPOINTS.ordersBySeller(sellerId),
		{ params: status ? { status } : undefined }
	);
	return response.data;
};

/**
 * Creates a Mercado Pago preference for an existing order.
 * Returns the payment URL (init_point).
 */
export const createOrderPreference = async (orderId: number): Promise<string> => {
	const response = await apiClient.post<{ init_point: string }>(
		API_ENDPOINTS.orderMercadoPagoPreference(orderId)
	);
	return response.data.init_point;
};

/**
 * Updates the status of an order (e.g. confirm delivery, mark as shipped).
 * The userId is sent as the X-User-Id header, as required by the API contract.
 * The trackingCode (optional) is included in the request body only when transitioning to SHIPPED.
 */
export const updateOrderStatus = async (
	orderId: number,
	data: OrderUpdateStatusDTO
): Promise<OrderApi> => {
	const { userId, ...body } = data;
	const headers: Record<string, string> = {};
	if (userId != null) {
		headers["X-User-Id"] = String(userId);
	}
	const response = await apiClient.patch<OrderApi>(
		API_ENDPOINTS.orderStatus(orderId),
		body,
		{ headers }
	);
	return response.data;
};
