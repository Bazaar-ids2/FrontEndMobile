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
	const userId = rawUserId !== undefined && rawUserId !== null && rawUserId !== ''
		? Number(rawUserId)
		: null;
	const hasUserId = userId !== null && !Number.isNaN(userId) && userId > 0;

	const loadCart = useCallback(async () => {
		if (!hasUserId || userId === null) {
			console.log('[Cart] loadCart skipped — no valid userId', { rawUserId, userId });
			return;
		}

		setIsLoading(true);
		setError(null);

		try {
			console.log('[Cart] Loading cart for userId:', userId);
			const cartItems = await getCart(userId);
			setItems(cartItems);
			console.log('[Cart] Loaded', cartItems.length, 'items');
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'No se pudo cargar el carrito';
			console.error('[Cart] loadCart error:', msg);
			setError(msg);
		} finally {
			setIsLoading(false);
		}
	}, [hasUserId, userId, rawUserId]);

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
				console.error('[Cart] addItem blocked — no valid userId', { rawUserId, userId });
				throw new Error('Debés iniciar sesión para agregar productos al carrito');
			}

			console.log('[Cart] addItem', { userId, productId, quantity });

			try {
				await addToCartApi(userId, productId, quantity);
				await loadCart();
				console.log('[Cart] addItem success');
			} catch (err) {
				console.error('[Cart] addItem error:', err);
				if (err instanceof ApiRequestError && err.status === 404) {
					console.log('[Cart] Cart not found, creating...');
					try {
						await createCart(userId);
						await addToCartApi(userId, productId, quantity);
						await loadCart();
						return;
					} catch (retryErr) {
						console.error('[Cart] Retry after createCart failed:', retryErr);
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
		[hasUserId, userId, rawUserId, loadCart]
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
