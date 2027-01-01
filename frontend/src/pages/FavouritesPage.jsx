import { useEffect, useState } from 'react';
import { apiGet } from '../api/client';
import { getCategories, getListingAvailability } from '../api/listings';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { FavouriteButton } from '../components/favourites/FavouriteButton';
import { ListingCard } from '../components/listings/ListingCard';
import { useFavourites } from '../hooks/useFavourites';
import { useUser } from '../hooks/useUser';
import { getUnavailableReason } from '../utils/favourites';
import './DiscoveryPage.css';
import '../components/favourites/Favourites.css';

async function loadSavedListing(saved, signal, userId) {
  try {
    const response = await apiGet(`/listings/${encodeURIComponent(saved.id)}`, { signal, userId });
    const listing = response?.data;
    if (!listing) return { saved, reason: 'No longer available' };
    const reason = getUnavailableReason(listing);
    if (reason) return { saved, listing, reason };

    let pickupWindow = null;
    try {
      const periods = await getListingAvailability(listing.id, { signal });
      pickupWindow = periods[0] || null;
    } catch (error) {
      if (error.name === 'AbortError') throw error;
    }
    return { saved, listing, pickupWindow };
  } catch (error) {
    if (error.status === 404 || error.status === 410) {
      return { saved, reason: 'No longer available or archived' };
    }
    throw error;
  }
}

function SavedBatches({ userId }) {
  const { favourites, removeFavourite } = useFavourites();
  const { users } = useUser();
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState(null);
  const requestKey = JSON.stringify([userId, favourites, retry]);

  useEffect(() => {
    const controller = new AbortController();
    if (!favourites.length) return () => controller.abort();

    Promise.all([
      Promise.all(favourites.map(saved => loadSavedListing(saved, controller.signal, userId))),
      getCategories({ signal: controller.signal }),
    ]).then(([items, categories]) => {
      if (!controller.signal.aborted) setResult({ requestKey, items, categories });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ requestKey, error });
    });

    return () => controller.abort();
  }, [favourites, requestKey, userId]);

  if (favourites.length === 0) return (
    <EmptyState title="No favourites yet" description="Save food batches using the heart button."
      action={{ label: 'Discover food', to: '/' }} />
  );

  if (!result || result.requestKey !== requestKey) {
    return <LoadingState message="Loading your favourites..." />;
  }

  if (result.error) return (
    <ErrorState title="Could not load favourites" message={result.error.message}
      onRetry={() => setRetry(value => value + 1)} />
  );

  const categoryNames = Object.fromEntries(result.categories.map(category => [category.id, category.name]));
  const businessNames = Object.fromEntries(users.map(user => [user.id, user.attributes?.businessName || user.name]));

  return (
    <div className="discovery-grid">
      {result.items.map(({ saved, listing, pickupWindow, reason }) => reason ? (
        <article className="favourites-unavailable" key={saved.id}>
          <h2>{listing?.title || saved.title}</h2>
          <p role="status">{reason}</p>
          <button type="button" className="btn btn--primary" onClick={() => removeFavourite(saved.id)}>
            Remove from favourites
          </button>
        </article>
      ) : (
        <ListingCard
          key={saved.id}
          listing={listing}
          pickupWindow={pickupWindow}
          categoryName={categoryNames[listing.categoryId] || ''}
          businessName={businessNames[listing.providerId] || ''}
          actionSlot={<FavouriteButton listing={listing} />}
        />
      ))}
    </div>
  );
}

export function FavouritesPage() {
  const { currentUser, isCustomer, loading } = useUser();

  return (
    <section className="page-section">
      <header className="page-header">
        <div>
          <h1 className="page-title">Favourites</h1>
          <p className="page-subtitle">Your saved surplus food batches.</p>
        </div>
      </header>
      {loading ? <LoadingState message="Loading account..." /> : isCustomer ? (
        <SavedBatches key={currentUser.id} userId={currentUser.id} />
      ) : (
        <EmptyState title="Customer accounts only" description="Switch to a customer account to manage favourites."
          action={{ label: 'Discover food', to: '/' }} />
      )}
    </section>
  );
}

export default FavouritesPage;
