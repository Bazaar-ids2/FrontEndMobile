import { API_ENDPOINTS } from "@constants/index";
import { apiClient } from "@services/api";
import type { CreateUserDTO, UserApi } from "@/types";

/**
 * Creates a new user account.
 */
export const createUser = async (data: CreateUserDTO): Promise<UserApi> => {
	const response = await apiClient.post<UserApi>(API_ENDPOINTS.users, data);
	return response.data;
};
