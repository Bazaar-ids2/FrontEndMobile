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
	addToCart as addToCartApi,
	removeFromCart as removeFromCartApi,
} from "@services/cart";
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
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({
	children,
}) => {
	const { isAuthenticated, user } = useAuth();
	const [items, setItems] = useState<CartItem[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const userId = user ? Number(String(user.id).trim()) : null;

	const loadCart = useCallback(async () => {
		if (!userId) return;

		setIsLoading(true);
		setError(null);

		try {
			const cartItems = await getCart(userId);
			setItems(cartItems);
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: "No se pudo cargar el carrito"
			);
		} finally {
			setIsLoading(false);
		}
	}, [userId]);

	useEffect(() => {
		if (isAuthenticated && userId) {
			loadCart();
		} else {
			setItems([]);
		}
	}, [isAuthenticated, userId, loadCart]);

	const addItem = useCallback(
		async (productId: number, quantity: number) => {
			if (!userId) return;

			try {
				await addToCartApi(userId, productId, quantity);
				await loadCart();
			} catch (err) {
				throw err instanceof Error
					? err
					: new Error("No se pudo agregar al carrito");
			}
		},
		[userId, loadCart]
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
