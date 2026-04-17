import { API_ENDPOINTS } from "@constants/index";
import { apiClient } from "@services/api";
import type {
	OrderApi,
	OrderApiStatus,
	OrderCreateDTO,
	OrderUpdateStatusDTO,
} from "@/types";

/**
 * Creates a new order.
 */
export const createOrder = async (data: OrderCreateDTO): Promise<OrderApi> => {
	const response = await apiClient.post<OrderApi>(API_ENDPOINTS.orders, data);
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
 * Updates the status of an order (e.g. confirm delivery, mark as shipped).
 */
export const updateOrderStatus = async (
	orderId: number,
	data: OrderUpdateStatusDTO
): Promise<OrderApi> => {
	const response = await apiClient.patch<OrderApi>(
		API_ENDPOINTS.orderStatus(orderId),
		data
	);
	return response.data;
};
