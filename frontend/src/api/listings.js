import { API_BASE_URL, apiGet, fetchAllPages } from './client';

const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

/**
 * Resolve a listing image path returned by the backend (e.g. "/images/food-rescue.svg")
 * into a full URL that the browser can load.
 */
export function resolveImageUrl(imagePath) {
  if (!imagePath) return null;
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  if (imagePath.startsWith('/')) return `${BACKEND_ORIGIN}${imagePath}`;
  return imagePath;
}

/**
 * Fetch paginated FoodRescue surplus batches from GET /api/listings.
 * Only non-empty query parameters are sent to the backend.
 */
export async function getListings(params = {}, options = {}) {
  const queryParams = {};

  if (params.search && params.search.trim()) {
    queryParams.search = params.search.trim();
  }
  if (params.categoryId) {
    queryParams.categoryId = params.categoryId;
  }
  if (params.minPrice !== undefined && params.minPrice !== '' && params.minPrice !== null) {
    queryParams.minPrice = params.minPrice;
  }
  if (params.maxPrice !== undefined && params.maxPrice !== '' && params.maxPrice !== null) {
    queryParams.maxPrice = params.maxPrice;
  }
  if (params.available !== undefined && params.available !== '' && params.available !== null) {
    queryParams.available = String(params.available);
  }
  if (params.dietaryTag) {
    queryParams.dietaryTag = params.dietaryTag;
  }
  if (params.minDiscount !== undefined && params.minDiscount !== '' && params.minDiscount !== null) {
    queryParams.minDiscount = params.minDiscount;
  }
  if (params.sort) {
    queryParams.sort = params.sort;
  }
  if (params.order) {
    queryParams.order = params.order;
  }
  if (params.page) {
    queryParams.page = params.page;
  }
  if (params.limit) {
    queryParams.limit = params.limit;
  }

  return apiGet('/listings', {
    params: queryParams,
    signal: options.signal,
  });
}

/**
 * Fetch a single surplus batch by ID from GET /api/listings/:id.
 */
export async function getListingById(id, options = {}) {
  const result = await apiGet(`/listings/${id}`, {
    signal: options.signal,
  });
  return result?.data || null;
}

/**
 * Fetch all FoodRescue categories from GET /api/categories.
 */
export async function getCategories(options = {}) {
  const result = await apiGet('/categories', { signal: options.signal });
  return result?.data || [];
}

/**
 * Fetch pickup window availability records for a single listing.
 */
export async function getListingAvailability(listingId, options = {}) {
  const result = await apiGet(`/listings/${listingId}/availability`, {
    signal: options.signal,
  });
  return result?.data || [];
}

/**
 * Fetch all reviews for a specific listing from GET /api/reviews?listingId=:id.
 */
export async function getListingReviews(listingId, options = {}) {
  return fetchAllPages('/reviews', {
    params: { listingId },
    signal: options.signal,
  });
}
