import { API_BASE_URL, API_ENDPOINTS } from "@constants/index";
import * as FileSystem from "expo-file-system/legacy";
import { ApiRequestError, apiClient, getAuthHeaders } from "@services/api";
import type {
  CategoryApi,
  ProductApi,
  ProductCardItem,
  ProductDetailItem,
  ProductUpdateDTO,
} from "@/types";

const toSellerName = (sellerId: number) => `Vendedor #${sellerId}`;

export const buildProductImageUrl = (filename?: string | null) => {
  if (!filename) {
    return null;
  }

  if (filename.startsWith("http://") || filename.startsWith("https://")) {
    return filename;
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
  const response = await apiClient.get<ProductsResponse>(API_ENDPOINTS.products, {
    params: { page, size }
  });
  return unwrapData(response.data).map(mapProductToCardItem);
};

export const getRecentProducts = async (page: number, size = 10) => {
  try {
    const response = await apiClient.get<ProductsResponse>(API_ENDPOINTS.recentProducts, {
      params: { page, size }
    });
    return unwrapData(response.data).map(mapProductToCardItem);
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
  const response = await apiClient.get<ProductsResponse>(
    buildProductsFilterUrl({ categoryIds, low, high, page, type, desc })
  );

  return unwrapData(response.data).map(mapProductToCardItem);
};

export const getProductsByCategory = async (
  categoryIds: Array<string | number> | string | number,
  page = 0
) => {
  return getFilteredProducts({ categoryIds, page });
};

export const searchProducts = async (query: string, page = 0) => {
  const [titleResponse, descriptionResponse] = await Promise.all([
    apiClient.get<ProductsResponse>(API_ENDPOINTS.productsSearchByTitle(query), {
      params: { page },
    }),
    apiClient.get<ProductsResponse>(
      API_ENDPOINTS.productsSearchByDescription(query),
      {
        params: { page },
      }
    ),
  ]);

  const titleProducts = unwrapData(titleResponse.data).map(mapProductToCardItem);
  const descriptionProducts = unwrapData(descriptionResponse.data).map(
    mapProductToCardItem
  );

  // Merge and remove duplicates by ID
  const allProducts = [...titleProducts, ...descriptionProducts];
  const uniqueProductsMap = new Map<string, ProductCardItem>();
  allProducts.forEach((product) => {
    uniqueProductsMap.set(product.id, product);
  });

  return Array.from(uniqueProductsMap.values());
};

export const getSellerListings = async (sellerId: number, page = 0, size = 50) => {
  try {
    const response = await apiClient.get<ProductsResponse>(API_ENDPOINTS.products, {
      params: { page, size }
    });
    // Fallback filter in case backend API doesn't support 'sellerId' query parameter
    return unwrapData(response.data)
      .filter((p) => p.sellerId === sellerId)
      .map((product) => ({
        id: String(product.id),
        name: product.title,
        price: product.price,
        stock: product.stock,
        status: product.state,
        image: buildProductImageUrl(product.pictures?.[0] ?? null),
      }));
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      return [];
    }
    throw error;
  }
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
  const tokenPreview = authHeaders.Authorization?.substring(0, 15);
  console.log(`[API Request] POST ${API_ENDPOINTS.products} (Fetch) - Auth: ${tokenPreview}***`);
  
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

export const updateProduct = async (
  productId: string | number,
  input: ProductUpdateDTO
) => {
  const response = await apiClient.put<ProductApi>(
    API_ENDPOINTS.productById(productId),
    input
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
  formData.append("pictures", file as unknown as Blob);

  const authHeaders = await getAuthHeaders();
  const tokenPreview = authHeaders.Authorization?.substring(0, 15);
  console.log(`[API Request] POST ${API_ENDPOINTS.addProductImage(productId)} (Fetch) - Auth: ${tokenPreview}***`);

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

  return (await response.json()) as string[]; // returns list of picture filenames
};
