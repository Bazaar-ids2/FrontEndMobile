import { API_ENDPOINTS } from "@constants/index";
import { apiClient, ApiRequestError } from "@services/api";
import type { VoucherApi, VoucherNormalized, VoucherCreateDTO, VoucherUpdateDTO } from "@/types";

/**
 * Normalize backend voucher format to our internal format
 */
const normalizeVoucher = (raw: VoucherApi): VoucherNormalized => ({
	id: raw.id,
	code: raw.code,
	discountPercentage: raw.percentage, // Map percentage → discountPercentage
	expirationDate: raw.dateExpired, // Map dateExpired → expirationDate
	active: raw.state === "ENABLE", // Map state to active boolean
	sellerId: raw.sellerId,
	createdAt: raw.createdAt,
	updatedAt: raw.updatedAt,
});

/**
 * Creates a new voucher for the seller.
 */
export const createVoucher = async (data: VoucherCreateDTO): Promise<VoucherNormalized> => {
	const response = await apiClient.post<VoucherApi>(
		API_ENDPOINTS.vouchers,
		data
	);
	return normalizeVoucher(response.data);
};

/**
 * Fetches a voucher by its code.
 * Validates the code and returns discount info if valid.
 * CA 2 (comprador): handles 404 (not found/expired) and 400 (invalid code format).
 */
export const getVoucherByCode = async (code: string): Promise<VoucherNormalized> => {
	try {
		const response = await apiClient.get<VoucherApi>(
			API_ENDPOINTS.voucherByCode(code)
		);
		return normalizeVoucher(response.data);
	} catch (error) {
		if (error instanceof ApiRequestError) {
			if (error.status === 404) {
				throw new Error(`Cupón "${code}" no encontrado`);
			}
			if (error.status === 400) {
				throw new Error("Código de cupón inválido");
			}
		}
		throw error;
	}
};

/**
 * Fetches all vouchers created by a seller.
 */
export const getVouchersBySeller = async (sellerId: number): Promise<VoucherNormalized[]> => {
	try {
		const response = await apiClient.get<VoucherApi[]>(
			API_ENDPOINTS.vouchersBySeller(sellerId)
		);
		return response.data.map(normalizeVoucher);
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
): Promise<VoucherNormalized> => {
	const response = await apiClient.patch<VoucherApi>(
		API_ENDPOINTS.voucherById(voucherId),
		data
	);
	return normalizeVoucher(response.data);
};

/**
 * Deletes a voucher by its ID.
 */
export const deleteVoucher = async (voucherId: number): Promise<void> => {
	await apiClient.delete(API_ENDPOINTS.voucherById(voucherId));
};
