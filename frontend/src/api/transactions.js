import { apiPost } from './client';

/**
 * Submit a new FoodRescue reservation request via POST /api/transactions.
 * Expected payload:
 *   { listingId, availabilityId, quantity, requestDetails?: { pickupNote }, consumerNote?: string | null }
 */
export async function createTransaction(payload, options = {}) {
  const result = await apiPost('/transactions', payload, {
    signal: options.signal,
  });
  return result?.data || null;
}
