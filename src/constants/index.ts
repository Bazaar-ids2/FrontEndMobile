export const API_BASE_URL = "https://gateway-yuvr.onrender.com/api";

export const API_TIMEOUT_MS = 15000;

export const API_ENDPOINTS = {
	products: "/products",
	productById: (id: string | number) => `/products/${id}`,
	recentProducts: "/products/recent",
	productsByCategory: (categoryId: string | number) =>
		`/products/category/${categoryId}`,
	categories: "/category",
	productImage: (filename: string) => `/products/images/${filename}`,
	cart: (userId: number) => `/carts/${userId}`,
	cartItem: (userId: number, productId: number) =>
		`/carts/${userId}/${productId}`,
} as const;
