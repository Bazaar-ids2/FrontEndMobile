import { API_ENDPOINTS } from "@constants/index";
import { apiClient } from "@services/api";
import { AuthUser, OwnProfileResponse, PublicUserResponse, UserUpdateDTO, PinSetupResponse, LoginResponse, BiometricSetupResponse } from "@/types";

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

export const getCurrentUser = async (): Promise<OwnProfileResponse> => {
  const response = await apiClient.get<OwnProfileResponse>(API_ENDPOINTS.profile);
  return response.data;
};

export const updateProfile = async (data: UserUpdateDTO): Promise<OwnProfileResponse> => {
  const response = await apiClient.patch<OwnProfileResponse>(API_ENDPOINTS.profile, data);
  return response.data;
};

export const getPublicProfile = async (userId: number | string): Promise<PublicUserResponse> => {
  const response = await apiClient.get<PublicUserResponse>(API_ENDPOINTS.publicProfile(userId));
  return response.data;
};

export const setupPin = async (pin: string): Promise<PinSetupResponse> => {
  const response = await apiClient.post<PinSetupResponse>(API_ENDPOINTS.pinSetup, { pin });
  return response.data;
};

export const loginWithPin = async (device_token: string, pin: string): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>(API_ENDPOINTS.pinLogin, { device_token, pin });
  return response.data;
};

export const setupBiometric = async (): Promise<BiometricSetupResponse> => {
  const response = await apiClient.post<BiometricSetupResponse>(API_ENDPOINTS.biometricSetup);
  return response.data;
};

export const loginWithBiometric = async (device_token: string): Promise<LoginResponse> => {
  const response = await apiClient.post<LoginResponse>(API_ENDPOINTS.biometricLogin, { device_token });
  return response.data;
};


export const updateProfilePicture = async (uri: string): Promise<OwnProfileResponse> => {
  const formData = new FormData();
  
  const filename = uri.split('/').pop() || 'profile.jpg';
  const match = /\.(\w+)$/.exec(filename);
  const type = match ? `image/${match[1]}` : `image`;

  try {
    const response = await fetch(uri);
    const blob = await response.blob();
    const file = new File([blob], filename, { type });
    formData.append('file', file);
  } catch (err) {
    console.error("[updateProfilePicture] Error preparing profile picture blob:", err);
    formData.append('file', {
      uri,
      name: filename,
      type,
    } as unknown as Blob);
  }

  const response = await apiClient.patch<OwnProfileResponse>(API_ENDPOINTS.profilePicture, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};
