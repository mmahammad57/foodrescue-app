import { useEffect, useState } from 'react';
import { useUser } from '../hooks/useUser';
import { readFavourites, writeFavourites, toggleFavouriteForUser } from '../utils/favourites';
import { FavouritesContext } from './favouritesContextValue';

export function FavouritesProvider({ children }) {
  const { currentUser, isCustomer } = useUser();
  const userId = isCustomer ? currentUser?.id : null;
  const [savedByUser, setSavedByUser] = useState(() => {
    try {
      return readFavourites(window.localStorage);
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      writeFavourites(window.localStorage, savedByUser);
    } catch {
      // Favourites still work for this session if storage is blocked.
    }
  }, [savedByUser]);

  const favourites = userId ? savedByUser[userId] || [] : [];

  function isFavourite(id) {
    return favourites.some(item => item.id === id);
  }

  function toggleFavourite(listing) {
    if (!userId || !listing?.id) return;
    setSavedByUser(previous => toggleFavouriteForUser(previous, userId, listing));
  }

  function removeFavourite(id) {
    if (!userId) return;
    setSavedByUser(previous => ({
      ...previous,
      [userId]: (previous[userId] || []).filter(item => item.id !== id),
    }));
  }

  return (
    <FavouritesContext.Provider value={{ favourites, isFavourite, toggleFavourite, removeFavourite }}>
      {children}
    </FavouritesContext.Provider>
  );
}
