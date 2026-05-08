import { apiClient } from "./api";
import { WishlistItemApi } from "@/types";

/**
 * Agrega un producto a la wishlist del usuario autenticado.
 * Endpoint: POST /wishlist/{productId}
 */
export const addToWishlist = async (productId: number | string): Promise<void> => {
	await apiClient.post(`/wishlist/${productId}`);
};

/**
 * Quita un producto de la wishlist del usuario autenticado.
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
