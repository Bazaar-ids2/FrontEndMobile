import React, {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";
import { useAuth } from "@context/AuthContext";
import {
	getCart,
	createCart,
	clearCart as clearCartApi,
	addToCart as addToCartApi,
	removeFromCart as removeFromCartApi,
} from "@services/cart";
import { ApiRequestError } from "@services/api";
import type { CartItem } from "@/types";

interface CartContextType {
	items: CartItem[];
	isLoading: boolean;
	error: string | null;
	itemCount: number;
	totalPrice: number;
	loadCart: () => Promise<void>;
	addItem: (productId: number, quantity: number) => Promise<void>;
	removeItem: (productId: number) => Promise<void>;
	updateItemQuantity: (productId: number, newQuantity: number) => Promise<void>;
	clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({
	children,
}) => {
	const { isAuthenticated, user } = useAuth();
	const [items, setItems] = useState<CartItem[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const rawUserId = user?.id;
	const userId = rawUserId !== undefined && rawUserId !== null && !Number.isNaN(Number(rawUserId))
		? Number(rawUserId)
		: null;
	const hasUserId = userId !== null && !Number.isNaN(userId) && userId > 0;

	const loadCart = useCallback(async () => {
		if (!hasUserId || userId === null) {
			return;
		}

		setIsLoading(true);
		setError(null);

		try {
			const cartItems = await getCart(userId);
			setItems(cartItems);
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'No se pudo cargar el carrito';
			setError(msg);
		} finally {
			setIsLoading(false);
		}
	}, [hasUserId, userId]);

	useEffect(() => {
		if (isAuthenticated && hasUserId) {
			loadCart();
		} else {
			setItems([]);
		}
	}, [isAuthenticated, hasUserId, loadCart]);

	const addItem = useCallback(
		async (productId: number, quantity: number) => {
			if (!hasUserId || userId === null) {
				throw new Error('Debés iniciar sesión para agregar productos al carrito');
			}

			try {
				await addToCartApi(userId, productId, quantity);
				await loadCart();
			} catch (err) {
				if (err instanceof ApiRequestError && err.status === 404) {
					try {
						await createCart(userId);
						await addToCartApi(userId, productId, quantity);
						await loadCart();
						return;
					} catch (retryErr) {
						throw retryErr instanceof Error
							? retryErr
							: new Error('No se pudo agregar al carrito');
					}
				}

				throw err instanceof Error
					? err
					: new Error('No se pudo agregar al carrito');
			}
		},
		[hasUserId, userId, loadCart]
	);

	const removeItem = useCallback(
		async (productId: number) => {
			if (!userId) return;

			try {
				await removeFromCartApi(userId, productId);
				setItems((prev) =>
					prev.filter((item) => item.productId !== productId)
				);
			} catch (err) {
				throw err instanceof Error
					? err
					: new Error("No se pudo eliminar del carrito");
			}
		},
		[userId]
	);

	const updateItemQuantity = useCallback(
		async (productId: number, newQuantity: number) => {
			if (!userId) return;

			const currentItem = items.find((i) => i.productId === productId);
			if (!currentItem) return;

			const delta = newQuantity - currentItem.quantity;
			if (delta === 0) return;

			try {
				// Optimistic update for UI responsiveness
				setItems((prev) =>
					prev.map((item) =>
						item.productId === productId
							? { ...item, quantity: newQuantity }
							: item
					)
				);

				await addToCartApi(userId, productId, delta);
				await loadCart();
			} catch (err) {
				// Rollback on error
				await loadCart();
				throw err instanceof Error
					? err
					: new Error("No se pudo actualizar la cantidad");
			}
		},
		[userId, items, loadCart]
	);

	const clearCart = useCallback(async () => {
		if (!userId) return;

		try {
			await clearCartApi(userId);
			setItems([]);
		} catch (err) {
			console.error("[CartContext] Error clearing cart:", err);
			// Optionally reload to sync state if delete failed
			await loadCart();
			throw err instanceof Error
				? err
				: new Error("No se pudo limpiar el carrito");
		}
	}, [userId, loadCart]);

	const itemCount = useMemo(
		() => items.reduce((sum, item) => sum + item.quantity, 0),
		[items]
	);

	const totalPrice = useMemo(
		() => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
		[items]
	);

	const value = useMemo(
		() => ({
			items,
			isLoading,
			error,
			itemCount,
			totalPrice,
			loadCart,
			addItem,
			removeItem,
			updateItemQuantity,
			clearCart,
		}),
		[
			items,
			isLoading,
			error,
			itemCount,
			totalPrice,
			loadCart,
			addItem,
			removeItem,
			updateItemQuantity,
			clearCart,
		]
	);

	return (
		<CartContext.Provider value={value}>{children}</CartContext.Provider>
	);
};

export const useCart = () => {
	const context = useContext(CartContext);
	if (!context) {
		throw new Error("useCart must be used within CartProvider");
	}
	return context;
};
