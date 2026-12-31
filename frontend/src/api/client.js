export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3001/api'
).replace(/\/+$/, '');

let activeUserId = null;

/**
 * Set the active user ID attached as the X-User-Id header on API requests.
 * @param {string | null} userId
 */
export function setActiveUserId(userId) {
  activeUserId = userId || null;
}

/**
 * Get the currently active user ID used by the API client.
 * @returns {string | null}
 */
export function getActiveUserId() {
  return activeUserId;
}

/**
 * Structured API error thrown by apiRequest when response.ok is false.
 */
export class ApiClientError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Central fetch wrapper for the FoodRescue REST API.
 * Supports GET, POST, PATCH, DELETE, attaches JSON headers and X-User-Id,
 * and throws a structured Error with status and message on failure.
 *
 * @param {string} endpoint - Path relative to API_BASE_URL (e.g. '/users', '/listings/lst-001')
 * @param {object} [options]
 * @param {string} [options.method='GET']
 * @param {object | string | FormData} [options.body]
 * @param {Record<string, string>} [options.headers]
 * @param {Record<string, string | number | boolean | undefined | null>} [options.params]
 * @param {string | null} [options.userId] - Optional per-request X-User-Id override
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<any>}
 */
export async function apiRequest(endpoint, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    params,
    userId,
    signal,
  } = options;

  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  let url = `${API_BASE_URL}${normalizedEndpoint}`;

  if (params && typeof params === 'object') {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }
  }

  const requestHeaders = new Headers(headers);

  const effectiveUserId = userId !== undefined ? userId : activeUserId;
  if (effectiveUserId && !requestHeaders.has('X-User-Id')) {
    requestHeaders.set('X-User-Id', effectiveUserId);
  }

  let preparedBody;
  if (body !== undefined && body !== null) {
    if (body instanceof FormData || typeof body === 'string') {
      preparedBody = body;
    } else {
      if (!requestHeaders.has('Content-Type')) {
        requestHeaders.set('Content-Type', 'application/json');
      }
      preparedBody = JSON.stringify(body);
    }
  }

  let response;
  try {
    response = await fetch(url, {
      method: method.toUpperCase(),
      headers: requestHeaders,
      body: preparedBody,
      signal,
    });
  } catch (networkError) {
    if (networkError?.name === 'AbortError') {
      throw networkError;
    }
    throw new ApiClientError(
      'Unable to reach the FoodRescue server. Make sure the backend is running.',
      { status: 0, code: 'NETWORK_ERROR', details: networkError?.message || null }
    );
  }

  const contentType = response.headers.get('content-type') || '';
  let payload = null;
  if (response.status !== 204) {
    if (contentType.includes('application/json')) {
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }
    } else {
      const text = await response.text();
      payload = text ? { message: text } : null;
    }
  }

  if (!response.ok) {
    const errorMessage =
      payload?.error?.message ||
      payload?.message ||
      response.statusText ||
      `Request failed with status ${response.status}`;

    throw new ApiClientError(errorMessage, {
      status: response.status,
      code: payload?.error?.code || 'HTTP_ERROR',
      details: payload?.error?.details || null,
    });
  }

  return payload;
}

export const apiGet = (endpoint, options = {}) =>
  apiRequest(endpoint, { ...options, method: 'GET' });

export const apiPost = (endpoint, body, options = {}) =>
  apiRequest(endpoint, { ...options, method: 'POST', body });

export const apiPatch = (endpoint, body, options = {}) =>
  apiRequest(endpoint, { ...options, method: 'PATCH', body });

export const apiDelete = (endpoint, options = {}) =>
  apiRequest(endpoint, { ...options, method: 'DELETE' });

/**
 * Fetch all pages of a paginated collection endpoint.
 * @param {string} endpoint
 * @param {object} [options]
 * @returns {Promise<Array>}
 */
export async function fetchAllPages(endpoint, options = {}) {
  const { params = {}, ...rest } = options;
  const allItems = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage) {
    const result = await apiGet(endpoint, {
      ...rest,
      params: { limit: 100, ...params, page },
    });

    if (Array.isArray(result?.data)) {
      allItems.push(...result.data);
    }

    hasNextPage = Boolean(result?.pagination?.hasNextPage);
    page += 1;
  }

  return allItems;
}
