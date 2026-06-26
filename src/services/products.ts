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

// Simple cache for product details to avoid redundant API calls, especially for deleted products (404s)
const productDetailCache: Record<number | string, ProductDetailItem | null> = {};

/**
 * Invalidates the detail cache for a specific product.
 * Should be called whenever a product is modified, deleted, or its stock changes.
 */
export const invalidateProductCache = (productId: string | number) => {
  if (productDetailCache[productId] !== undefined) {
    console.log(`[ProductsService] Invalidating cache for product ${productId}`);
    delete productDetailCache[productId];
  }
};

// Track in-flight requests to avoid redundant concurrent calls for the same product
const inFlightProductRequests: Record<number | string, Promise<ProductDetailItem> | undefined> = {};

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
  size?: number;
  type?: "price" | "createdAt";
  desc?: boolean;
};
const buildProductsFilterUrl = ({
  categoryIds,
  low,
  high,
  page = 0,
  size,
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

  if (size !== undefined) {
    params.append("size", String(size));
  }

  return `${API_ENDPOINTS.productsFilter}?${params.toString()}`;
};
export const getFilteredProducts = async ({
  categoryIds,
  low,
  high,
  page = 0,
  size,
  type,
  desc,
}: ProductFilterParams = {}) => {
  const url = buildProductsFilterUrl({ categoryIds, low, high, page, size, type, desc });
  console.log(`[ProductsService] GET ${url}`);


  const response = await apiClient.get<ProductsResponse>(url);

  const products = unwrapData(response.data);
  await resolveSellerNames(products);
  return products.map(mapProductToCardItem);
};

export const getProductsByCategory = async (
  categoryIds: Array<string | number> | string | number,
  page = 0,
  size?: number
) => {
  return getFilteredProducts({ categoryIds, page, size });
};

export const searchProducts = async (query: string, page = 0, size = 10) => {
  const titleUrl = API_ENDPOINTS.productsSearchByTitle(query);
  const descUrl = API_ENDPOINTS.productsSearchByDescription(query);
  const params = { page, size };

  console.log(`[ProductsService] GET ${titleUrl}`, { params });
  console.log(`[ProductsService] GET ${descUrl}`, { params });

  const [titleResponse, descriptionResponse] = await Promise.all([
    apiClient.get<ProductsResponse>(titleUrl, {
      params,
    }),
    apiClient.get<ProductsResponse>(descUrl, {
      params,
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
  if (productDetailCache[productId] !== undefined) {
    if (productDetailCache[productId] === null) {
      throw new ApiRequestError("No existe el producto", 404);
    }
    return productDetailCache[productId] as ProductDetailItem;
  }

  // If there's already a request in flight for this product, return that promise
  if (inFlightProductRequests[productId]) {
    return inFlightProductRequests[productId];
  }

  const fetchProduct = async () => {
    try {
      const productResponse = await apiClient.get<ProductApi>(API_ENDPOINTS.productById(productId));
      const productData = productResponse.data;

      const [categories, sellerProfile] = await Promise.all([
        getCategories(),
        getPublicProfile(productData.sellerId).catch(() => undefined),
      ]);

      console.log(`[ProductsService] Response: received details for product ${productId}`);

      const categoriesById = new Map(categories.map((category) => [category.id, category]));
      const detailItem = mapProductToDetailItem(productData, categoriesById, sellerProfile);
      
      productDetailCache[productId] = detailItem;
      return detailItem;
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 404) {
        productDetailCache[productId] = null;
      }
      throw error;
    } finally {
      // Clear from in-flight requests once settled
      delete inFlightProductRequests[productId];
    }
  };

  const requestPromise = fetchProduct();
  inFlightProductRequests[productId] = requestPromise;
  
  return requestPromise;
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
    try {
      const response = await fetch(dataJsonFile.uri);
      const blob = await response.blob();
      const file = new File([blob], dataJsonFile.name, { type: dataJsonFile.type });
      formData.append("data", file);
    } catch (err) {
      console.error("[buildCreateProductFormData] Error preparing data blob:", err);
      formData.append("data", dataJsonFile as unknown as Blob);
    }
  } else {
    formData.append("data", JSON.stringify(dataPayload));
  }

  const pictureFiles = await Promise.all(
    input.pictures.map(async (pic, index) => {
      try {
        const response = await fetch(pic.uri);
        const blob = await response.blob();
        const filename = pic.name || `image-${index}.jpg`;
        const mimeType = pic.type || "image/jpeg";
        return new File([blob], filename, { type: mimeType });
      } catch (err) {
        console.error(`[buildCreateProductFormData] Error preparing pic blob at index ${index}:`, err);
        return {
          uri: pic.uri,
          type: pic.type || "image/jpeg",
          name: pic.name || `image-${index}.jpg`,
        } as unknown as Blob;
      }
    })
  );

  pictureFiles.forEach((file) => {
    formData.append("pictures", file);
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
  invalidateProductCache(productId);
  await apiClient.delete(API_ENDPOINTS.productById(productId));
};

export const toggleProductState = async (productId: string | number) => {
  invalidateProductCache(productId);
  const response = await apiClient.patch<ProductApi>(
    API_ENDPOINTS.productState(productId)
  );
  return response.data;
};

export const changeStock = async (productId: string | number, quantity: number) => {
  console.log('--- [STOCK UPDATE DEBUG] changeStock START ---');
  console.log(`[changeStock] Product ID: ${productId}, Quantity to add: ${quantity}`);
  
  try {
    invalidateProductCache(productId);
    const response = await apiClient.patch<ProductApi>(
      API_ENDPOINTS.productStock(productId, quantity)
    );
    console.log('[changeStock] Response Status:', response.status);
    console.log('[changeStock] Response Body:', JSON.stringify(response.data, null, 2));
    console.log('--- [STOCK UPDATE DEBUG] changeStock END ---');
    return response.data;
  } catch (error) {
    console.log('[changeStock] ERROR:', error);
    console.log('--- [STOCK UPDATE DEBUG] changeStock END (FAILED) ---');
    throw error;
  }
};

export const updateProduct = async (
  productId: string | number,
  input: ProductUpdateDTO
) => {
  console.log('--- [EDIT LISTING DEBUG] updateProduct START ---');
  console.log(`[updateProduct] Request ID: ${productId}`);
  console.log('[updateProduct] Request Payload:', JSON.stringify(input, null, 2));
  
  const authHeaders = await getAuthHeaders();
  // We assume the user is not an admin for regular listing edits. 
  // If the app supports admin edits, this should come from the auth context.
  const isAdmin = false; 

  try {
    invalidateProductCache(productId);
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
    console.log('[updateProduct] Response Status:', response.status);
    console.log('[updateProduct] Response Body:', JSON.stringify(response.data, null, 2));
    console.log('--- [EDIT LISTING DEBUG] updateProduct END ---');
    return response.data;
  } catch (error) {
    console.log('[updateProduct] ERROR:', error);
    console.log('--- [EDIT LISTING DEBUG] updateProduct END (FAILED) ---');
    throw error;
  }
};

export const deleteProductImage = async (filename: string) => {
  console.log('--- [EDIT LISTING DEBUG] deleteProductImage START ---');
  console.log(`[deleteProductImage] Filename: ${filename}`);
  try {
    // We don't have productId here easily, so we can't invalidate specific product cache.
    // However, usually addProductImage or updateProduct will follow or precede.
    const response = await apiClient.delete(API_ENDPOINTS.deleteProductImage(filename));
    console.log('[deleteProductImage] Response Status:', response.status);
    console.log('--- [EDIT LISTING DEBUG] deleteProductImage END ---');
  } catch (error) {
    console.log('[deleteProductImage] ERROR:', error);
    console.log('--- [EDIT LISTING DEBUG] deleteProductImage END (FAILED) ---');
    throw error;
  }
};

export const addProductImage = async (
  productId: string | number,
  image: { uri: string; name: string; type: string }
) => {
  console.log('--- [EDIT LISTING DEBUG] addProductImage START ---');
  console.log(`[addProductImage] Product ID: ${productId}`);
  
  // Normalize type and filename
  let mimeType = image.type;
  let finalName = image.name;

  const ext = image.name.split('.').pop()?.toLowerCase();
  if (ext === 'jpg' || ext === 'jpeg') {
    mimeType = 'image/jpeg';
    // If it's .jpg, try renaming to .jpeg to see if backend is extension-sensitive
    if (ext === 'jpg') {
      finalName = image.name.replace(/\.jpg$/i, '.jpeg');
    }
  } else if (ext === 'png') {
    mimeType = 'image/png';
  } else if (ext === 'webp') {
    mimeType = 'image/webp';
  }

  console.log('[addProductImage] Processed File Info:', { 
    uri: image.uri, 
    originalName: image.name,
    finalName: finalName,
    originalType: image.type,
    finalType: mimeType 
  });

  const formData = new FormData();
  try {
    const res = await fetch(image.uri);
    const blob = await res.blob();
    const file = new File([blob], finalName, { type: mimeType });
    formData.append("file", file);
  } catch (err) {
    console.error("[uploadAttachment] Error preparing image blob:", err);
    const file: FormDataFilePart = {
      uri: image.uri,
      type: mimeType,
      name: finalName,
    };
    formData.append("file", file as unknown as Blob);
  }

  const authHeaders = await getAuthHeaders();

  try {
    invalidateProductCache(productId);
    const url = `${API_BASE_URL}${API_ENDPOINTS.addProductImage(productId)}`;
    console.log(`[addProductImage] POST ${url}`);
    
    const response = await fetch(url, {
      method: "POST",
      headers: {
        ...authHeaders,
      },
      body: formData,
    });

    console.log('[addProductImage] Response Status:', response.status);
    
    const textBody = await response.text();
    console.log('[addProductImage] Raw Response Body:', textBody);

    if (!response.ok) {
      console.log('--- [EDIT LISTING DEBUG] addProductImage END (FAILED) ---');
      throw new ApiRequestError(textBody || "No se pudo subir la imagen", response.status);
    }

    try {
      const responseData = JSON.parse(textBody) as string[];
      console.log('[addProductImage] Parsed Response:', responseData);
      console.log('--- [EDIT LISTING DEBUG] addProductImage END ---');
      return responseData;
    } catch (e) {
      console.log('[addProductImage] Response is not JSON, returning raw text as array');
      console.log('--- [EDIT LISTING DEBUG] addProductImage END ---');
      return [textBody];
    }
  } catch (error) {
    console.log('[addProductImage] ERROR:', error);
    console.log('--- [EDIT LISTING DEBUG] addProductImage END (FAILED/EXCEPTION) ---');
    throw error;
  }
};
