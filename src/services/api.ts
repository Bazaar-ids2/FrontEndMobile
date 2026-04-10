import axios, { AxiosError } from "axios";
import { API_BASE_URL, API_TIMEOUT_MS } from "@constants/index";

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

apiClient.interceptors.response.use(
	(response) => response,
	(error: AxiosError<{ message?: string; detail?: string; title?: string }>) => {
		const status = error.response?.status;
		const responseData = error.response?.data;
		const apiMessage = responseData?.message ?? responseData?.detail ?? responseData?.title;
		const networkMessage = !error.response ? error.message : undefined;
		const fallbackMessage =
			status === 404
				? "Recurso no encontrado"
				: status === 500
					? "Error interno del servidor"
					: networkMessage ?? "No se pudo conectar con la API";

		return Promise.reject(new ApiRequestError(apiMessage ?? fallbackMessage, status));
	}
);
