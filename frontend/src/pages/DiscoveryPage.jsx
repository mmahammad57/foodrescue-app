import { useEffect, useState } from 'react';
import {
  getCategories,
  getListingAvailability,
  getListings,
} from '../api/listings';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { FavouriteButton } from '../components/favourites/FavouriteButton';
import { ListingCard } from '../components/listings/ListingCard';
import { ListingFilters } from '../components/listings/ListingFilters';
import { Pagination } from '../components/listings/Pagination';
import { useUser } from '../hooks/useUser';
import './DiscoveryPage.css';

const PAGE_LIMIT = 12;

const INITIAL_FILTERS = {
  search: '',
  categoryId: '',
  minPriceAzn: '',
  maxPriceAzn: '',
  available: '',
  dietaryTag: '',
  minDiscount: '',
  sortOption: 'createdAt:desc',
};

// Convert user-entered AZN value into integer qepik for the backend API
function aznToQepik(aznValue) {
  if (aznValue === '' || aznValue === null || aznValue === undefined) {
    return undefined;
  }
  const parsed = Number(aznValue);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return undefined;
  }
  return Math.round(parsed * 100);
}

export function DiscoveryPage() {
  const { users } = useUser();

  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);

  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [pickupWindows, setPickupWindows] = useState({});
  const [pagination, setPagination] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const minPriceQepik = aznToQepik(filters.minPriceAzn);
  const maxPriceQepik = aznToQepik(filters.maxPriceAzn);
  const priceRangeInvalid =
    minPriceQepik !== undefined &&
    maxPriceQepik !== undefined &&
    minPriceQepik > maxPriceQepik;

  // Load FoodRescue categories once on mount
  useEffect(() => {
    const controller = new AbortController();

    getCategories({ signal: controller.signal })
      .then((data) => {
        setCategories(data);
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setCategories([]);
        }
      });

    return () => controller.abort();
  }, []);

  // Fetch filtered, sorted, paginated listings from the backend
  useEffect(() => {
    if (priceRangeInvalid) {
      return undefined;
    }

    const controller = new AbortController();
    const [sortField, sortOrder] = filters.sortOption.split(':');

    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await getListings(
          {
            search: filters.search,
            categoryId: filters.categoryId,
            minPrice: minPriceQepik,
            maxPrice: maxPriceQepik,
            available: filters.available,
            dietaryTag: filters.dietaryTag,
            minDiscount: filters.minDiscount ? Number(filters.minDiscount) : undefined,
            sort: sortField,
            order: sortOrder,
            page,
            limit: PAGE_LIMIT,
          },
          { signal: controller.signal }
        );

        const items = response?.data || [];
        setListings(items);
        setPagination(response?.pagination || null);

        // Load pickup windows for the current page's batches in parallel
        const windowEntries = await Promise.all(
          items.map(async (item) => {
            try {
              const periods = await getListingAvailability(item.id, {
                signal: controller.signal,
              });
              return [item.id, periods[0] || null];
            } catch {
              return [item.id, null];
            }
          })
        );

        if (!controller.signal.aborted) {
          setPickupWindows(Object.fromEntries(windowEntries));
        }
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setError(
          err instanceof Error
            ? err
            : new Error('Unable to load surplus food batches.')
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [filters, minPriceQepik, maxPriceQepik, page, priceRangeInvalid, retryCount]);

  // Reset to page 1 whenever any search, filter, or sort value changes (M02.06)
  function handleFilterChange(field, value) {
    setFilters((prev) => ({
      ...prev,
      [field]: value,
    }));
    setPage(1);
  }

  function handleResetFilters() {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  }

  function handlePageChange(nextPage) {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleRetry() {
    setRetryCount((count) => count + 1);
  }

  // Simple lookup maps for category names and business names
  const categoryNames = {};
  for (const category of categories) {
    categoryNames[category.id] = category.name;
  }

  const businessNames = {};
  for (const user of users) {
    businessNames[user.id] = user.attributes?.businessName || user.name;
  }

  return (
    <section className="page-section discovery-page">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">Surplus Food Marketplace</p>
          <h1 className="page-title">Discover Surplus Food Batches</h1>
          <p className="page-subtitle">
            Rescue fresh discounted food from local bakeries, cafes, and campus markets before
            each pickup window closes.
          </p>
        </div>

        {pagination && !loading && !error && (
          <p className="discovery-page__count">
            <strong>{pagination.totalItems}</strong>{' '}
            {pagination.totalItems === 1 ? 'batch' : 'batches'} found
          </p>
        )}
      </header>

      <ListingFilters
        filters={filters}
        categories={categories}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilters}
        priceRangeInvalid={priceRangeInvalid}
      />

      {loading && <LoadingState message="Loading surplus food batches..." />}

      {!loading && error && (
        <ErrorState
          title="Could not load surplus batches"
          message={error.message}
          onRetry={handleRetry}
        />
      )}

      {!loading && !error && listings.length === 0 && (
        <EmptyState
          title="No matching batches found"
          description="Try adjusting your search keywords, price range, dietary tag, or minimum discount."
          action={{ label: 'Reset Filters', onClick: handleResetFilters }}
        />
      )}

      {!loading && !error && listings.length > 0 && (
        <>
          <div className="discovery-grid">
            {listings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                categoryName={categoryNames[listing.categoryId] || ''}
                businessName={businessNames[listing.providerId] || ''}
                pickupWindow={pickupWindows[listing.id] || null}
                actionSlot={<FavouriteButton listing={listing} />}
              />
            ))}
          </div>

          <Pagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </section>
  );
}

export default DiscoveryPage;
