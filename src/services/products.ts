import { API_BASE_URL, API_ENDPOINTS } from "@constants/index";
import { apiClient } from "@services/api";
import type {
  CategoryApi,
  ProductApi,
  ProductCardItem,
  ProductDetailItem,
} from "@/types";

const toSellerName = (sellerId: number) => `Vendedor #${sellerId}`;

export const buildProductImageUrl = (filename?: string | null) => {
  if (!filename) {
    return null;
  }

  const safeFilename = encodeURIComponent(filename);
  return `${API_BASE_URL}${API_ENDPOINTS.productImage(safeFilename)}`;
};

const mapProductToCardItem = (product: ProductApi): ProductCardItem => ({
  id: String(product.id),
  name: product.title,
  price: product.price,
  seller: toSellerName(product.sellerId),
  image: buildProductImageUrl(product.pictures?.[0] ?? null),
  categoryId: String(product.categoryId),
});

const mapProductToDetailItem = (
  product: ProductApi,
  categoriesById: Map<number, CategoryApi>
): ProductDetailItem => ({
  id: String(product.id),
  name: product.title,
  price: product.price,
  stock: product.stock,
  description: product.description,
  category: categoriesById.get(product.categoryId)?.title ?? "Sin categoría",
  seller: {
    name: toSellerName(product.sellerId),
    avatar: null,
  },
  images:
    product.pictures
      ?.map((filename) => buildProductImageUrl(filename))
      .filter((imageUrl): imageUrl is string => Boolean(imageUrl)) ?? [],
});

export const getCategories = async () => {
  const response = await apiClient.get<CategoryApi[]>(API_ENDPOINTS.categories);
  return response.data;
};

export const getProducts = async () => {
  const response = await apiClient.get<ProductApi[]>(API_ENDPOINTS.products);
  return response.data.map(mapProductToCardItem);
};

export const getRecentProducts = async () => {
  const response = await apiClient.get<ProductApi[]>(API_ENDPOINTS.recentProducts);
  return response.data.map(mapProductToCardItem);
};

export const getProductsByCategory = async (categoryId: string | number) => {
  const response = await apiClient.get<ProductApi[]>(
    API_ENDPOINTS.productsByCategory(categoryId)
  );

  return response.data.map(mapProductToCardItem);
};

export const getProductById = async (productId: string | number) => {
  const [productResponse, categories] = await Promise.all([
    apiClient.get<ProductApi>(API_ENDPOINTS.productById(productId)),
    getCategories(),
  ]);

  const categoriesById = new Map(categories.map((category) => [category.id, category]));

  return mapProductToDetailItem(productResponse.data, categoriesById);
};

export interface CreateProductInput {
  sellerId: number;
  title: string;
  description: string;
  price: number;
  stock: number;
  categoryId: number;
  pictures: Array<{ uri: string; name: string; type: string }>;
}

export const createProduct = async (input: CreateProductInput) => {
  const formData = new FormData();

  const dataPayload = {
    sellerId: input.sellerId,
    title: input.title,
    description: input.description,
    price: input.price,
    stock: input.stock,
    categoryId: input.categoryId,
  };

  formData.append("data", JSON.stringify(dataPayload));

  input.pictures.forEach((pic, index) => {
    const file = {
      uri: pic.uri,
      type: pic.type || "image/jpeg",
      name: pic.name || `image-${index}.jpg`,
    };
    formData.append("pictures", file as any);
  });

  const response = await apiClient.post<ProductApi>(
    API_ENDPOINTS.products,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return mapProductToCardItem(response.data);
};
