const STORAGE_KEY = 'foodrescue:favourites:v1';

export function readFavourites(storage) {
  try {
    const value = JSON.parse(storage.getItem(STORAGE_KEY) || '{}');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([id, items]) =>
      id !== '__proto__' && id !== 'constructor' && id !== 'prototype' && Array.isArray(items)
    ).map(([id, items]) => [id, [...new Map(items.filter(item =>
      typeof item?.id === 'string'
    ).map(item => [item.id, item])).values()]]));
  } catch {
    return {};
  }
}

export function writeFavourites(storage, favourites) {
  storage.setItem(STORAGE_KEY, JSON.stringify(favourites));
}

export function toggleFavouriteForUser(favourites, userId, listing) {
  const items = favourites[userId] || [];
  const exists = items.some(item => item.id === listing.id);
  return {
    ...favourites,
    [userId]: exists
      ? items.filter(item => item.id !== listing.id)
      : [...items, { id: listing.id, title: listing.title || listing.id }],
  };
}

export function getUnavailableReason(listing) {
  if (listing.archived || listing.archivedAt || listing.status === 'archived') return 'Archived';
  if (listing.active === false || listing.isActive === false || listing.status === 'inactive') return 'Inactive';
  if (listing.expired) return 'Expired';
  if (listing.availableQuantity === 0) return 'Sold out';
  if (listing.available === false || listing.isAvailable === false) return 'Unavailable';
  return null;
}
