import { API_ENDPOINTS } from "@constants/index";
import { apiClient } from "@services/api";
import { AuthUser } from "@/types";

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export const registerUser = async (data: RegisterInput): Promise<AuthUser> => {
  const response = await apiClient.post<AuthUser>(API_ENDPOINTS.register, data);
  return response.data;
};

export const forgotPassword = async (email: string) => {
  const response = await apiClient.post(API_ENDPOINTS.forgotPassword, { email });
  return response.data;
};

export const resetPassword = async (token: string, password: string) => {
  const response = await apiClient.post(API_ENDPOINTS.resetPassword, {
    token,
    new_password: password,
    confirm_password: password,
  });
  return response.data;
};

export const getCurrentUser = async (): Promise<AuthUser> => {
  const response = await apiClient.get<AuthUser>(API_ENDPOINTS.profile);
  return response.data;
};
