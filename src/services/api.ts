import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import * as SecureStore from "expo-secure-store";
import { API_BASE_URL, API_TIMEOUT_MS, AUTH_TOKEN_KEY, REFRESH_TOKEN_KEY, API_ENDPOINTS } from "@constants/index";
import { getUserIdFromToken } from "@utils/index";
import { authEventEmitter } from "./authEvents";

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

let isRefreshing = false;
let failedQueue: Array<{
	resolve: (token: string) => void;
	reject: (error: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
	failedQueue.forEach((prom) => {
		if (error) {
			prom.reject(error);
		} else if (token) {
			prom.resolve(token);
		}
	});

	failedQueue = [];
};

apiClient.interceptors.request.use(async (config) => {
	// Log request in development
	if (__DEV__) {
		console.log(`[API REQUEST] ${config.method?.toUpperCase()} ${config.url}`, config.data ? { data: config.data } : "");
	}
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
		}
	} catch (err) {
		console.error("Error in request interceptor:", err);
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
	(response) => {
		if (__DEV__) {
			console.log(`[API RESPONSE] ${response.config.method?.toUpperCase()} ${response.config.url}`, {
				status: response.status,
				data: response.data,
			});
		}
		return response;
	},
	async (error: AxiosError<{ message?: string; detail?: string; title?: string; details?: string; error_description?: string; error?: string }>) => {
		const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
		const status = error.response?.status;

		if (status === 401 && !originalRequest._retry) {
			const isAuthRequest = 
				originalRequest.url?.includes(API_ENDPOINTS.login) || 
				originalRequest.url?.includes(API_ENDPOINTS.googleAuth) ||
				originalRequest.url?.includes(API_ENDPOINTS.refresh);

			if (!isAuthRequest) {
				if (isRefreshing) {
					try {
						const token = await new Promise<string>((resolve, reject) => {
							failedQueue.push({ resolve, reject });
						});
						originalRequest.headers.set("Authorization", `Bearer ${token}`);
						return apiClient(originalRequest);
					} catch (err) {
						return Promise.reject(err);
					}
				}

				originalRequest._retry = true;
				isRefreshing = true;

				try {
					const refreshToken = await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
					if (!refreshToken) {
						throw new Error("No refresh token available");
					}

					// Use a separate axios instance or the same one but with a different URL
					// to avoid interceptor loop (though we check for isAuthRequest above)
					const response = await axios.post(`${API_BASE_URL}${API_ENDPOINTS.refresh}`, {
						refresh_token: refreshToken,
					});

					const { access_token, refresh_token: newRefreshToken } = response.data;

					await SecureStore.setItemAsync(AUTH_TOKEN_KEY, access_token);
					if (newRefreshToken) {
						await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, newRefreshToken);
					}

					apiClient.defaults.headers.common["Authorization"] = `Bearer ${access_token}`;
					originalRequest.headers.set("Authorization", `Bearer ${access_token}`);

					processQueue(null, access_token);
					return apiClient(originalRequest);
				} catch (refreshError) {
					processQueue(refreshError, null);
					await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
					await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
					authEventEmitter.emit("logout");
					return Promise.reject(refreshError);
				} finally {
					isRefreshing = false;
				}
			}
		}

		// Handle other errors (same as before)
		const method = error.config?.method?.toUpperCase();
		const url = error.config?.url;
		const responseData = error.response?.data;

		// Extremely loud logging for diagnostics
		if (__DEV__) {
			console.log("**************************************************");
			console.log(`[API ERROR DEBUG] ${method} ${url}`);
			console.log(`[API ERROR DEBUG] Status: ${status}`);
			if (responseData) {
				console.log("[API ERROR DEBUG] Response Body:", JSON.stringify(responseData, null, 2));
			}
			console.log("**************************************************");
		}

		// Handle string message, array of messages, or nested object
		const extractMessage = (val: unknown): string | undefined => {
			if (typeof val === 'string' && val.trim()) return val;
			if (Array.isArray(val) && val.length > 0) return val.join('; ');
			return undefined;
		};

		let apiMessage = extractMessage(responseData?.detail);
		// If detail is the generic MP error message, try title or message (case-insensitive)
		if (apiMessage?.toLowerCase().includes("check response for details")) {
			apiMessage = extractMessage(responseData?.title) ?? extractMessage(responseData?.message);
		}

		apiMessage =
			apiMessage ??
			extractMessage(responseData?.message) ??
			extractMessage(responseData?.detail) ??
			extractMessage(responseData?.details) ??
			extractMessage(responseData?.title) ??
			extractMessage(responseData?.error) ??
			extractMessage(responseData?.error_description);

		let fallbackMessage: string;

		if (!error.response) {
			// No response at all — network error, timeout, DNS, etc.
			if (error.code === "ECONNABORTED") {
				fallbackMessage = "La solicitud tardó demasiado. Revisá tu conexión e intentá de nuevo.";
			} else {
				fallbackMessage = "Sin conexión a internet. Revisá tu red e intentá de nuevo.";
			}
		} else if (status === 404) {
			fallbackMessage = "No se encontró lo que buscabas. Puede que ya no exista.";
		} else if (status === 500) {
			fallbackMessage = "Hubo un problema en nuestro servidor. Intentá de nuevo en unos momentos.";
		} else {
			fallbackMessage = "Ocurrió un error inesperado. Por favor, intentá de nuevo.";
		}

		if (status && status >= 500 && status < 600) {
			return Promise.reject(new ApiRequestError("Hubo un problema en nuestro servidor. Intentá de nuevo en unos momentos.", status));
		}

		return Promise.reject(new ApiRequestError(apiMessage ?? fallbackMessage, status));
	}
);
