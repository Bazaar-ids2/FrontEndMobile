import { API_BASE_URL, API_ENDPOINTS } from "@constants/index";
import * as FileSystem from "expo-file-system/legacy";
import { ApiRequestError, apiClient, getAuthHeaders } from "@services/api";
import { getPublicProfile } from "@services/users";
import type {
  CategoryApi,
  ProductApi,
  ProductCardItem,
  ProductDetailItem,
  ProductUpdateDTO,
  PublicUserResponse,
} from "@/types";

const toSellerName = (sellerId: number) => `Vendedor #${sellerId}`;

export const buildProductImageUrl = (filename?: string | null) => {
  if (!filename) {
    return null;
  }

  const raw = filename.trim();

  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    return raw;
  }

  // Backend responses may include full API paths instead of plain filenames.
  if (raw.startsWith("/api/")) {
    const apiRoot = API_BASE_URL.replace(/\/api\/?$/, "");
    return `${apiRoot}${encodeURI(raw)}`;
  }

  if (raw.startsWith("/")) {
    return `${API_BASE_URL}${encodeURI(raw)}`;
  }

  if (raw.includes("/")) {
    return `${API_BASE_URL}/${encodeURI(raw)}`;
  }

  const safeFilename = encodeURIComponent(raw);
  return `${API_BASE_URL}${API_ENDPOINTS.productImage(safeFilename)}`;
};

// Simple cache for seller profiles to avoid redundant API calls
const sellerProfileCache: Record<number, PublicUserResponse> = {};

const resolveSellerNames = async (products: ProductApi[]): Promise<void> => {
  const uniqueSellerIds = Array.from(new Set(products.map(p => p.sellerId)))
    .filter(id => !sellerProfileCache[id]);

  if (uniqueSellerIds.length > 0) {
    await Promise.all(
      uniqueSellerIds.map(async (id) => {
        try {
          const profile = await getPublicProfile(id);
          sellerProfileCache[id] = profile;
        } catch (error) {
          console.warn(`[ProductsService] Could not fetch profile for seller ${id}:`, error);
          // Create a dummy profile for the cache to avoid repeated failing calls
          sellerProfileCache[id] = {
            id,
            name: toSellerName(id),
            description: null,
            profile_picture_url: null,
            is_blocked: false
          };
        }
      })
    );
  }
};

const mapProductToCardItem = (product: ProductApi): ProductCardItem => {
  const sellerProfile = sellerProfileCache[product.sellerId];
  return {
    id: String(product.id),
    name: product.title,
    price: product.price,
    seller: sellerProfile?.name ?? toSellerName(product.sellerId),
    image: buildProductImageUrl(product.pictures?.[0] ?? null),
    categoryId: String(product.categoryId),
    stock: product.stock,
    status: product.state,
    sellerId: product.sellerId,
    isSellerBlocked: sellerProfile?.is_blocked ?? false,
  };
};

const mapProductToDetailItem = (
  product: ProductApi,
  categoriesById: Map<number, CategoryApi>,
  sellerProfile?: PublicUserResponse
): ProductDetailItem => ({
  id: String(product.id),
  name: product.title,
  price: product.price,
  stock: product.stock,
  description: product.description,
  category: categoriesById.get(product.categoryId)?.title ?? "Sin categoría",
  seller: {
    name: sellerProfile?.name ?? toSellerName(product.sellerId),
    avatar: sellerProfile?.profile_picture_url ?? null,
    isBlocked: sellerProfile?.is_blocked ?? false,
  },
  sellerId: product.sellerId,
  rawState: product.state,
  images:
    product.pictures
      ?.map((filename) => buildProductImageUrl(filename))
      .filter((imageUrl): imageUrl is string => Boolean(imageUrl)) ?? [],
});

export const getCategories = async () => {
  const response = await apiClient.get<CategoryApi[]>(API_ENDPOINTS.categories);
  return response.data;
};

type ProductsResponse = ProductApi[] | { content?: ProductApi[]; data?: ProductApi[]; items?: ProductApi[] };

const unwrapData = (data: ProductsResponse): ProductApi[] => {
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.content)) return data.content;
  if (data && Array.isArray(data.data)) return data.data;
  if (data && Array.isArray(data.items)) return data.items;
  return [];
};

export const getProducts = async (page = 0, size = 50) => {
  const url = API_ENDPOINTS.products;
  const params = { page, size };
  console.log(`[ProductsService] GET ${url}`, { params });
  
  const response = await apiClient.get<ProductsResponse>(url, { params });
  const products = unwrapData(response.data);
  await resolveSellerNames(products);
  return products.map(mapProductToCardItem);
};

export const getRecentProducts = async (page: number, size = 10) => {
  const url = API_ENDPOINTS.recentProducts;
  const params = { page, size };
  console.log(`[ProductsService] GET ${url}`, { params });

  try {
    const response = await apiClient.get<ProductsResponse>(url, { params });
    const products = unwrapData(response.data);
    await resolveSellerNames(products);
    return products.map(mapProductToCardItem);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      return [];
    }
    throw error;
  }
};

type ProductFilterParams = {
  categoryIds?: Array<string | number> | string | number;
  low?: number;
  high?: number;
  page?: number;
  type?: "price" | "createdAt";
  desc?: boolean;
};
const buildProductsFilterUrl = ({
  categoryIds,
  low,
  high,
  page = 0,
  type,
  desc,
}: ProductFilterParams) => {
  const params = new URLSearchParams();


  if (categoryIds !== undefined) {
    const categoryIdList = Array.isArray(categoryIds)
      ? categoryIds
      : [categoryIds];
    categoryIdList.forEach((categoryId) => {
      params.append("categoryIds", String(categoryId));
    });
  }

  if (low !== undefined) {
    params.append("low", String(low));
  }

  if (high !== undefined) {
    params.append("high", String(high));
  }

  if (type !== undefined) {
    params.append("type", type);
  }

  if (desc !== undefined) {
    params.append("desc", String(desc));
  }

  params.append("page", String(page));

  return `${API_ENDPOINTS.productsFilter}?${params.toString()}`;
};
export const getFilteredProducts = async ({
  categoryIds,
  low,
  high,
  page = 0,
  type,
  desc,
}: ProductFilterParams = {}) => {
  const url = buildProductsFilterUrl({ categoryIds, low, high, page, type, desc });
  console.log(`[ProductsService] GET ${url}`);


  const response = await apiClient.get<ProductsResponse>(url);

  const products = unwrapData(response.data);
  await resolveSellerNames(products);
  return products.map(mapProductToCardItem);
};

export const getProductsByCategory = async (
  categoryIds: Array<string | number> | string | number,
  page = 0
) => {
  return getFilteredProducts({ categoryIds, page });
};

export const searchProducts = async (query: string, page = 0) => {
  const titleUrl = API_ENDPOINTS.productsSearchByTitle(query);
  const descUrl = API_ENDPOINTS.productsSearchByDescription(query);
  const params = { page };

  console.log(`[ProductsService] GET ${titleUrl}`, { params });
  console.log(`[ProductsService] GET ${descUrl}`, { params });

  const [titleResponse, descriptionResponse] = await Promise.all([
    apiClient.get<ProductsResponse>(titleUrl, {
      params: { page },
    }),
    apiClient.get<ProductsResponse>(descUrl, {
      params: { page },
    }),
  ]);

  const titleProductsData = unwrapData(titleResponse.data);
  const descriptionProductsData = unwrapData(descriptionResponse.data);

  // Merge and remove duplicates by ID first, then resolve names
  const allRawProducts = [...titleProductsData, ...descriptionProductsData];
  const uniqueRawMap = new Map<number, ProductApi>();
  allRawProducts.forEach(p => uniqueRawMap.set(p.id, p));
  const uniqueRawProducts = Array.from(uniqueRawMap.values());

  await resolveSellerNames(uniqueRawProducts);

  return uniqueRawProducts.map(mapProductToCardItem);
};

export const getSellerListings = async (sellerId: number, page = 0, size = 50): Promise<ProductCardItem[]> => {
  try {
    const response = await apiClient.get<ProductsResponse>(API_ENDPOINTS.productsBySeller(sellerId), {
      params: { sellerId, page, size }
    });
    const products = unwrapData(response.data);
    await resolveSellerNames(products);
    return products.map(mapProductToCardItem);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      return [];
    }
    throw error;
  }
};

export const getProductsBySeller = getSellerListings;

export const getProductById = async (productId: string | number) => {
  const productResponse = await apiClient.get<ProductApi>(API_ENDPOINTS.productById(productId));
  const productData = productResponse.data;

  const [categories, sellerProfile] = await Promise.all([
    getCategories(),
    getPublicProfile(productData.sellerId).catch(() => undefined),
  ]);

  console.log(`[ProductsService] Response: received details for product ${productId}`);

  const categoriesById = new Map(categories.map((category) => [category.id, category]));

  return mapProductToDetailItem(productData, categoriesById, sellerProfile);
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

type FormDataFilePart = {
  uri: string;
  type: string;
  name: string;
};

type CreatePayloadMode = "jsonDataUri" | "jsonString";

const createMultipartJsonDataPart = async (dataPayload: {
  sellerId: number;
  title: string;
  description: string;
  price: number;
  stock: number;
  categoryId: number;
}) => {
  if (!FileSystem.cacheDirectory) {
    throw new ApiRequestError("No se pudo acceder al almacenamiento temporal");
  }

  const jsonPath = `${FileSystem.cacheDirectory}create-product-data-${Date.now()}.json`;
  await FileSystem.writeAsStringAsync(jsonPath, JSON.stringify(dataPayload), {
    encoding: FileSystem.EncodingType.UTF8,
  });

  return {
    uri: jsonPath,
    type: "application/json",
    name: "data.json",
  };
};

const buildCreateProductFormData = async (
  input: CreateProductInput,
  mode: CreatePayloadMode
) => {
  const formData = new FormData();

  const dataPayload = {
    sellerId: input.sellerId,
    title: input.title,
    description: input.description,
    price: input.price,
    stock: input.stock,
    categoryId: input.categoryId,
  };

  if (mode === "jsonDataUri") {
    const dataJsonFile = await createMultipartJsonDataPart(dataPayload);
    formData.append("data", dataJsonFile as unknown as Blob);
  } else {
    formData.append("data", JSON.stringify(dataPayload));
  }

  input.pictures.forEach((pic, index) => {
    const file: FormDataFilePart = {
      uri: pic.uri,
      type: pic.type || "image/jpeg",
      name: pic.name || `image-${index}.jpg`,
    };
    formData.append("pictures", file as unknown as Blob);
  });

  return formData;
};

const postCreateProduct = async (formData: FormData) => {
  const authHeaders = await getAuthHeaders();
  
  const response = await fetch(`${API_BASE_URL}${API_ENDPOINTS.products}`, {
    method: "POST",
    headers: {
      Accept: "*/*",
      ...authHeaders,
    },
    body: formData,
  });

  if (!response.ok) {
    const textBody = await response.text();
    let parsedBody: { message?: string; detail?: string; title?: string } | null = null;

    try {
      parsedBody = JSON.parse(textBody);
    } catch {
      parsedBody = null;
    }

    const apiMessage = parsedBody?.message ?? parsedBody?.detail ?? parsedBody?.title;
    throw new ApiRequestError(apiMessage ?? "No se pudo conectar con la API", response.status);
  }

  return (await response.json()) as ProductApi;
};

export const createProduct = async (input: CreateProductInput) => {
  try {
    const createdProduct = await postCreateProduct(
      await buildCreateProductFormData(input, "jsonDataUri")
    );
    return mapProductToCardItem(createdProduct);
  } catch (error) {
    const networkFailed =
      error instanceof Error && /network request failed/i.test(error.message);

    if (!networkFailed) {
      throw error;
    }

    const createdProduct = await postCreateProduct(
      await buildCreateProductFormData(input, "jsonString")
    );
    return mapProductToCardItem(createdProduct);
  }
};

export const deleteProduct = async (productId: string | number) => {
  await apiClient.delete(API_ENDPOINTS.productById(productId));
};

export const toggleProductState = async (productId: string | number) => {
  const response = await apiClient.patch<ProductApi>(
    API_ENDPOINTS.productState(productId)
  );
  return response.data;
};

export const changeStock = async (productId: string | number, quantity: number) => {
  const response = await apiClient.patch<ProductApi>(
    API_ENDPOINTS.productStock(productId, quantity)
  );
  return response.data;
};

export const updateProduct = async (
  productId: string | number,
  input: ProductUpdateDTO
) => {
  const authHeaders = await getAuthHeaders();
  // We assume the user is not an admin for regular listing edits. 
  // If the app supports admin edits, this should come from the auth context.
  const isAdmin = false; 

  const response = await apiClient.put<ProductApi>(
    API_ENDPOINTS.productById(productId),
    input,
    {
      headers: {
        ...authHeaders,
        "X-User-Admin": String(isAdmin),
      },
    }
  );
  return response.data;
};

export const deleteProductImage = async (filename: string) => {
  await apiClient.delete(API_ENDPOINTS.deleteProductImage(filename));
};

export const addProductImage = async (
  productId: string | number,
  image: { uri: string; name: string; type: string }
) => {
  const formData = new FormData();
  const file: FormDataFilePart = {
    uri: image.uri,
    type: image.type || "image/jpeg",
    name: image.name || "image.jpg",
  };
  formData.append("file", file as unknown as Blob);

  const authHeaders = await getAuthHeaders();

  const response = await fetch(
    `${API_BASE_URL}${API_ENDPOINTS.addProductImage(productId)}`,
    {
      method: "POST",
      headers: {
        Accept: "*/*",
        ...authHeaders,
      },
      body: formData,
    }
  );

  if (!response.ok) {
    const textBody = await response.text();
    throw new ApiRequestError(textBody || "No se pudo subir la imagen", response.status);
  }

  const text = await response.text();
  if (!text) {
    return [];
  }

  try {
    return JSON.parse(text) as string[];
  } catch (err) {
    console.warn("[ProductsService] addProductImage: Failed to parse response as JSON:", text);
    return [];
  }
};
