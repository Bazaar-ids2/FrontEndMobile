import { API_ENDPOINTS } from "@constants/index";
import { apiClient, ApiRequestError } from "@services/api";
import type { VoucherApi, VoucherCreateDTO, VoucherUpdateDTO } from "@/types";

/**
 * Creates a new voucher for the seller.
 */
export const createVoucher = async (data: VoucherCreateDTO): Promise<VoucherApi> => {
	const response = await apiClient.post<VoucherApi>(
		API_ENDPOINTS.vouchers,
		data
	);
	return response.data;
};

/**
 * Fetches a voucher by its code.
 * Validates the code and returns discount info if valid.
 */
export const getVoucherByCode = async (code: string): Promise<VoucherApi> => {
	try {
		const response = await apiClient.get<VoucherApi>(
			API_ENDPOINTS.voucherByCode(code)
		);
		return response.data;
	} catch (error) {
		if (error instanceof ApiRequestError && error.status === 404) {
			throw new Error(`Cupón "${code}" no encontrado o expirado`);
		}
		throw error;
	}
};

/**
 * Fetches all vouchers created by a seller.
 */
export const getVouchersBySeller = async (sellerId: number): Promise<VoucherApi[]> => {
	try {
		const response = await apiClient.get<VoucherApi[]>(
			API_ENDPOINTS.vouchersBySeller(sellerId)
		);
		return response.data;
	} catch (error) {
		if (error instanceof ApiRequestError && error.status === 404) {
			return [];
		}
		throw error;
	}
};

/**
 * Updates an existing voucher.
 */
export const updateVoucher = async (
	voucherId: number,
	data: VoucherUpdateDTO
): Promise<VoucherApi> => {
	const response = await apiClient.patch<VoucherApi>(
		API_ENDPOINTS.voucherById(voucherId),
		data
	);
	return response.data;
};

/**
 * Deletes a voucher by its ID.
 */
export const deleteVoucher = async (voucherId: number): Promise<void> => {
	await apiClient.delete(API_ENDPOINTS.voucherById(voucherId));
};
