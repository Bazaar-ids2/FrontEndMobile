export interface ProductApi {
	id: number;
	sellerId: number;
	title: string;
	description: string;
	price: number;
	stock: number;
	categoryId: number;
	state: "NULL" | "ENABLE" | "DISABLE" | "WHITOUT_STOCK";
	pictures: string[];
	views: number;
	createdAt: string;
	updatedAt: string;
}

export interface CategoryApi {
	id: number;
	title: string;
	description: string;
}

export interface ProductCardItem {
	id: string;
	name: string;
	price: number;
	seller: string;
	image: string | null;
	categoryId: string;
}

export interface ProductDetailItem {
	id: string;
	name: string;
	price: number;
	stock: number;
	description: string;
	category: string;
	seller: {
		name: string;
		avatar: string | null;
	};
	images: string[];
}
