import { apiClient } from "./api";
import type { WishlistItemApi, WishlistCheckResponse } from "@/types";

/**
 * Agrega un producto a la wishlist del usuario autenticado.
 * Endpoint: POST /wishlist/{productId}
 */
export const addToWishlist = async (productId: number | string): Promise<void> => {
	await apiClient.post(`/wishlist/${productId}`);
};

/**
 * Elimina un producto de la wishlist del usuario autenticado.
 * Endpoint: DELETE /wishlist/{productId}
 */
export const removeFromWishlist = async (productId: number | string): Promise<void> => {
	await apiClient.delete(`/wishlist/${productId}`);
};

/**
 * Obtiene la wishlist del usuario autenticado.
 * Endpoint: GET /wishlist
 */
export const getWishlist = async (): Promise<WishlistItemApi[]> => {
	const response = await apiClient.get("/wishlist");
	return response.data;
};

/**
 * Verifica si un producto específico está en la wishlist del usuario autenticado.
 * Endpoint: GET /wishlist/{productId}/check
 */
export const checkWishlistStatus = async (productId: number | string): Promise<WishlistCheckResponse> => {
	const response = await apiClient.get(`/wishlist/${productId}/check`);
	console.log(`[API DEBUG] GET /wishlist/${productId}/check response:`, response.data);
	return response.data;
};

