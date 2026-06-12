import { API_ENDPOINTS } from "@constants/index";
import { apiClient } from "@services/api";
import { buildProductImageUrl } from "@services/products";
import { getPublicProfile } from "@services/users";
import type { CartApiResponse, CartItem, ProductApi, PublicUserResponse } from "@/types";
import { getCategories } from "@services/products";

/**
 * Fetches the cart for a given user from the gateway.
 * Enriches each cart entry with product details (name, price, image, stock).
 */
export const getCart = async (userId: number): Promise<CartItem[]> => {
	const cartResponse = await apiClient.get<CartApiResponse>(
		API_ENDPOINTS.cart,
		{ headers: { "X-User-Id": String(userId) } }
	);

	const productEntries = Object.entries(cartResponse.data.products);

	if (productEntries.length === 0) {
		return [];
	}

	const productRequests = productEntries.map(([productId]) =>
		apiClient
			.get<ProductApi>(API_ENDPOINTS.productById(productId))
			.then((res) => res.data)
			.catch(() => null)
	);

	const [products, categories] = await Promise.all([
		Promise.all(productRequests),
		getCategories(),
	]);
	const categoriesById = new Map(categories.map((c) => [c.id, c]));


	const items: CartItem[] = [];

	// Resolve seller names for products in cart to display friendly seller info
	const uniqueSellerIds = Array.from(new Set(products.filter(Boolean).map((p) => p!.sellerId)));
	const sellerCache: Record<number, PublicUserResponse | null> = {};
	if (uniqueSellerIds.length > 0) {
		await Promise.all(
			uniqueSellerIds.map(async (sid) => {
				try {
					const profile = await getPublicProfile(sid);
					sellerCache[sid] = profile;
				} catch (err) {
					sellerCache[sid] = null;
				}
			})
		);
	}

	for (let i = 0; i < productEntries.length; i++) {
		const [productIdStr, quantity] = productEntries[i];
		const product = products[i];

		if (!product) continue;

		items.push({
			productId: Number(productIdStr),
			name: product.title,
			price: product.price,
			quantity,
			stock: product.stock,
			sellerId: product.sellerId,
			image: buildProductImageUrl(product.pictures?.[0] ?? null),
			categoryId: product.categoryId,
			categoryName: categoriesById.get(product.categoryId)?.title ?? "Sin categoria",
			sellerName: sellerCache[product.sellerId]?.name ?? `Vendedor #${product.sellerId}`,
		});
	}

	return items;
};

/**
 * Creates an empty cart for the given user.
 */
export const createCart = async (userId: number): Promise<void> => {
	await apiClient.post(API_ENDPOINTS.cart, null, {
		headers: { "X-User-Id": String(userId) },
	});
};

/**
 * Adds a product to the user's cart or updates its quantity.
 */
export const addToCart = async (
	userId: number,
	productId: number,
	quantity: number
): Promise<void> => {
	// Send quantity as query param (some APIs) AND in body (others)
	await apiClient.post(API_ENDPOINTS.cartItem(productId), { quantity }, {
		params: { quantity },
		headers: { "X-User-Id": String(userId) },
	});
};

/**
 * Removes a product from the user's cart.
 */
export const removeFromCart = async (
	userId: number,
	productId: number
): Promise<void> => {
	await apiClient.delete(API_ENDPOINTS.cartItem(productId), {
		headers: { "X-User-Id": String(userId) },
	});
};

/**
 * Clears the entire cart for the given user.
 */
export const clearCart = async (userId: number): Promise<void> => {
	await apiClient.delete(API_ENDPOINTS.cart, {
		headers: { "X-User-Id": String(userId) },
	});
};
