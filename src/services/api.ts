import axios, { AxiosError } from "axios";
import * as SecureStore from "expo-secure-store";
import { API_BASE_URL, API_TIMEOUT_MS, AUTH_TOKEN_KEY } from "@constants/index";
import { getUserIdFromToken } from "@utils/index";

export class ApiRequestError extends Error {
	readonly status?: number;

	constructor(message: string, status?: number) {
		super(message);
		this.name = "ApiRequestError";
		this.status = status;
	}
}

export const apiClient = axios.create({
	baseURL: API_BASE_URL,
	timeout: API_TIMEOUT_MS,
	headers: {
		"Content-Type": "application/json",
	},
});

const isExpectedClientError = (status?: number) =>
	typeof status === "number" && status >= 400 && status < 500;

apiClient.interceptors.request.use(async (config) => {
	try {
		const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
		if (token) {
			const authHeader = `Bearer ${token}`;
			config.headers.set("Authorization", authHeader);

			// TEMPORARY: Extract user ID and send it in X-User-Id header
			// This will be handled by the API Gateway in the future.
			const userId = getUserIdFromToken(token);
			if (userId) {
				config.headers["X-User-Id"] = String(userId);
			}

			// Masked token for security
			if (__DEV__) {
				console.debug(
					`[API Request] ${config.method?.toUpperCase()} ${config.url} - Authorization: Bearer ${token.substring(0, 5)}***, X-User-Id: ${userId}`
				);
			}
		}
	} catch (error) {
		if (__DEV__) {
			console.debug("[API Interceptor] Auth retrieval error", error);
		}
	}
	return config;
});

export const getAuthHeaders = async (): Promise<Record<string, string>> => {
	const token = await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
	if (!token) return {};
	
	const headers: Record<string, string> = {
		Authorization: `Bearer ${token}`,
	};

	const userId = getUserIdFromToken(token);
	if (userId) {
		headers["X-User-Id"] = userId;
	}

	return headers;
};

apiClient.interceptors.response.use(
	(response) => response,
	(error: AxiosError<{ message?: string; detail?: string; title?: string }>) => {
		const isProducts404 = error.config?.url?.includes("/products") && error.response?.status === 404;
		const isCart400 = error.config?.url?.includes("/carts/") && error.response?.status === 400;
		// CA 2 (Vouchers): 409 conflict for duplicate code is an expected business error
		const isVoucher409 = error.config?.url?.includes("/vouchers") && error.response?.status === 409;
		const status = error.response?.status;

		if (!isProducts404 && !isCart400 && !isVoucher409 && (!error.response || (status !== undefined && status >= 500))) {
			console.error("[API Error]", {
				url: error.config?.url,
				method: error.config?.method,
				status,
				data: error.response?.data,
				message: error.message,
				code: error.code,
			});
		}

		if (error.response?.status === 401) {
			SecureStore.deleteItemAsync(AUTH_TOKEN_KEY).catch(err => 
				__DEV__ && console.debug("[API Interceptor] Error clearing token on 401:", err)
			);
		}

		const responseData = error.response?.data as Record<string, unknown> | undefined;
		// Handle string message, array of messages, or nested object
		const extractMessage = (val: unknown): string | undefined => {
			if (typeof val === 'string' && val.trim()) return val;
			if (Array.isArray(val) && val.length > 0) return val.join('; ');
			return undefined;
		};
		const apiMessage =
			extractMessage(responseData?.message) ??
			extractMessage(responseData?.detail) ??
			extractMessage(responseData?.title) ??
			extractMessage(responseData?.error);

		let fallbackMessage: string;

		if (!error.response) {
			// No response at all — network error, timeout, DNS, etc.
			if (error.code === "ECONNABORTED") {
				fallbackMessage = "Tiempo de espera agotado. El servidor tardó demasiado en responder.";
			} else {
				fallbackMessage = `Error de red: ${error.message ?? "No se pudo conectar con la API"}`;
			}
		} else if (status === 404) {
			fallbackMessage = "Recurso no encontrado";
		} else if (status === 500) {
			fallbackMessage = "Error interno del servidor";
		} else {
			fallbackMessage = `Error del servidor (${status ?? "desconocido"})`;
		}

		return Promise.reject(new ApiRequestError(apiMessage ?? fallbackMessage, status));
	}
);
