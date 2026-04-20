import { API_ENDPOINTS } from "@constants/index";
import { apiClient } from "@services/api";
import type { LoginDTO, LoginResponse } from "@/types";

/**
 * Authenticates a user and returns bearer token data.
 */
export const loginUser = async (data: LoginDTO): Promise<LoginResponse> => {
	const response = await apiClient.post<LoginResponse>(API_ENDPOINTS.authLogin, data);
	return response.data;
};
