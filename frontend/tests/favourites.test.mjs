import test from 'node:test';
import assert from 'node:assert/strict';
import {
  readFavourites, writeFavourites, toggleFavouriteForUser, getUnavailableReason,
} from '../src/utils/favourites.js';

const listing = { id: 'lst-001', title: 'Bread' };

test('adding and toggling removes without duplicates', () => {
  const added = toggleFavouriteForUser({}, 'usr-021', listing);
  assert.deepEqual(added['usr-021'], [listing]);
  const removed = toggleFavouriteForUser(added, 'usr-021', listing);
  assert.deepEqual(removed['usr-021'], []);
  assert.deepEqual(added['usr-021'], [listing]);
});

test('account isolation and persistence', () => {
  const a = toggleFavouriteForUser({}, 'usr-021', listing);
  const both = toggleFavouriteForUser(a, 'usr-022', { id: 'lst-002', title: 'Soup' });
  const data = new Map();
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  writeFavourites(storage, both);
  assert.deepEqual(readFavourites(storage), both);
  assert.deepEqual(toggleFavouriteForUser(both, 'usr-021', listing)['usr-022'], both['usr-022']);
});

test('invalid storage is safe', () => {
  assert.deepEqual(readFavourites({ getItem: () => 'invalid JSON' }), {});
});

test('unavailable, archived, inactive and expired batches', () => {
  assert.equal(getUnavailableReason({ status: 'archived' }), 'Archived');
  assert.equal(getUnavailableReason({ active: false }), 'Inactive');
  assert.equal(getUnavailableReason({ expired: true }), 'Expired');
  assert.equal(getUnavailableReason({ availableQuantity: 0 }), 'Sold out');
  assert.equal(getUnavailableReason({ available: false }), 'Unavailable');
  assert.equal(getUnavailableReason({ availableQuantity: 3 }), null);
});
