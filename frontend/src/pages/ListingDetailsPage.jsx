import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { apiGet } from '../api/client';
import {
  getCategories,
  getListingAvailability,
  getListingById,
  getListingReviews,
  resolveImageUrl,
} from '../api/listings';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorState } from '../components/common/ErrorState';
import { LoadingState } from '../components/common/LoadingState';
import { ReservationRequestForm } from '../components/listings/ReservationRequestForm';
import { useUser } from '../hooks/useUser';
import {
  calculateDiscountPercent,
  formatDateTime,
  formatPickupWindow,
  formatPrice,
} from '../utils/formatters';
import './ListingDetailsPage.css';

function renderStars(rating) {
  const filled = Math.max(0, Math.min(5, Math.round(rating)));
  return '★'.repeat(filled) + '☆'.repeat(5 - filled);
}

function getStatusBadgeInfo(listing, availableQuantity, isExpired) {
  if (listing.status === 'archived') {
    return { label: 'Archived', variant: 'neutral' };
  }
  if (listing.status === 'inactive') {
    return { label: 'Inactive', variant: 'neutral' };
  }
  if (isExpired) {
    return { label: 'Expired', variant: 'expired' };
  }
  if (availableQuantity === 0) {
    return { label: 'Sold Out', variant: 'danger' };
  }
  return { label: 'Active', variant: 'success' };
}

export function ListingDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const { users, currentUser } = useUser();

  const prefillQuantity = location.state?.prefillQuantity ?? 1;

  const [listing, setListing] = useState(null);
  const [pickupWindow, setPickupWindow] = useState(null);
  const [provider, setProvider] = useState(null);
  const [categoryName, setCategoryName] = useState('');
  const [reviews, setReviews] = useState([]);

  const [loadedId, setLoadedId] = useState(null);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  // Fetch listing details, live pickup window, provider info, category, and reviews
  useEffect(() => {
    const controller = new AbortController();

    async function loadDetails() {
      try {
        const [listingData, availabilityList, reviewsList, categoriesList] =
          await Promise.all([
            getListingById(id, { signal: controller.signal }),
            getListingAvailability(id, { signal: controller.signal }).catch(() => []),
            getListingReviews(id, { signal: controller.signal }).catch(() => []),
            getCategories({ signal: controller.signal }).catch(() => []),
          ]);

        if (!listingData) {
          throw new Error('This surplus food batch could not be found.');
        }

        // Load public provider profile so direct URL / F5 refresh always shows business details
        let providerData = null;
        try {
          const providerResult = await apiGet(`/users/${listingData.providerId}`, {
            signal: controller.signal,
          });
          providerData = providerResult?.data || null;
        } catch {
          providerData = null;
        }

        if (controller.signal.aborted) return;

        const matchedCategory = categoriesList.find(
          (cat) => cat.id === listingData.categoryId
        );

        setListing(listingData);
        setPickupWindow(availabilityList[0] || null);
        setProvider(providerData);
        setCategoryName(matchedCategory?.name || '');
        setReviews(reviewsList);
        setImageFailed(false);
        setError(null);
        setLoadedId(id);
      } catch (err) {
        if (err?.name === 'AbortError') return;
        setListing(null);
        setError(
          err instanceof Error
            ? err
            : new Error('Unable to load surplus batch details.')
        );
        setLoadedId(id);
      }
    }

    loadDetails();

    return () => controller.abort();
  }, [id, retryCount]);

  // Refresh live listing and pickup window after a reservation is created
  async function handleReservationCreated() {
    try {
      const [updatedListing, updatedAvailability] = await Promise.all([
        getListingById(id),
        getListingAvailability(id),
      ]);
      if (updatedListing) {
        setListing(updatedListing);
      }
      if (Array.isArray(updatedAvailability)) {
        setPickupWindow(updatedAvailability[0] || null);
      }
    } catch {
      // Keep current screen intact if background refresh fails
    }
  }

  function handleRetry() {
    setError(null);
    setLoadedId(null);
    setRetryCount((count) => count + 1);
  }

  const isLoading = loadedId !== id;

  if (isLoading) {
    return (
      <section className="page-section listing-details-page">
        <Link to="/" className="details-back-link">
          ← Back to Discover
        </Link>
        <LoadingState message="Loading surplus batch details..." />
      </section>
    );
  }

  if (error || !listing) {
    const isNotFound = error?.status === 404;
    return (
      <section className="page-section listing-details-page">
        <Link to="/" className="details-back-link">
          ← Back to Discover
        </Link>
        <ErrorState
          title={isNotFound ? 'Surplus batch not found' : 'Could not load batch details'}
          message={
            isNotFound
              ? 'This listing ID does not exist or may have been removed.'
              : error?.message || 'An unexpected error occurred.'
          }
          onRetry={isNotFound ? undefined : handleRetry}
        />
        <div className="details-error-actions">
          <Link to="/" className="btn btn--secondary">
            Back to Discover
          </Link>
        </div>
      </section>
    );
  }

  const attributes = listing.attributes || {};
  const originalPrice = attributes.originalPrice ?? listing.price;
  const discountPercent = calculateDiscountPercent(originalPrice, listing.price);
  const dietaryTags = attributes.dietaryTags || [];
  const allergens = attributes.allergens || [];
  const pickupLocation = attributes.pickupLocation || 'Pickup counter listed by business';

  const availableQuantity =
    pickupWindow?.availableQuantity ?? listing.availableQuantity ?? 0;
  const isExpired = Boolean(listing.expired || pickupWindow?.expired);
  const statusBadge = getStatusBadgeInfo(listing, availableQuantity, isExpired);

  const imageUrl = !imageFailed ? resolveImageUrl(listing.images?.[0]) : null;
  const pickupWindowText =
    pickupWindow?.startAt && pickupWindow?.endAt
      ? formatPickupWindow(pickupWindow.startAt, pickupWindow.endAt)
      : 'No pickup window scheduled';

  const businessName =
    provider?.attributes?.businessName || provider?.name || 'Local Food Partner';
  const businessAddress = provider?.attributes?.businessAddress || provider?.location || '';
  const businessType = provider?.attributes?.businessType || '';
  const openingHours = provider?.attributes?.openingHours || '';

  // Map user IDs to display names for the reviews section
  const userNamesById = {};
  for (const user of users) {
    userNamesById[user.id] = user.name;
  }

  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviewCount
      : 0;

  return (
    <section className="page-section listing-details-page">
      <div className="details-topbar">
        <Link to="/" className="details-back-link">
          ← Back to Discover
        </Link>

        {/* Integration slot: Favourite toggle button (M04) */}
        <div className="details-topbar__actions" data-slot="favourite-action" />
      </div>

      <div className="details-layout">
        {/* Left column: Batch overview, provider card, and reviews */}
        <div className="details-main">
          <article className="card details-hero">
            <div className="details-hero__media">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={listing.title}
                  className="details-hero__image"
                  onError={() => setImageFailed(true)}
                />
              ) : (
                <div className="details-hero__fallback" aria-hidden="true">
                  <span>FR</span>
                </div>
              )}

              {discountPercent > 0 && (
                <span className="details-hero__discount">-{discountPercent}% OFF</span>
              )}
            </div>

            <div className="details-hero__content">
              <div className="details-badges">
                <span
                  className={`details-badge details-badge--${statusBadge.variant}`}
                >
                  {statusBadge.label}
                </span>
                {categoryName && (
                  <span className="details-badge details-badge--category">
                    {categoryName}
                  </span>
                )}
              </div>

              <h1 className="details-hero__title">{listing.title}</h1>
              <p className="details-hero__description">{listing.description}</p>

              {/* Price, pickup window, and remaining stock summary */}
              <div className="details-metrics">
                <div className="details-metric">
                  <span className="details-metric__label">Discounted price</span>
                  <div className="details-metric__price-row">
                    <strong className="details-metric__price">
                      {formatPrice(listing.price)}
                    </strong>
                    {originalPrice > listing.price && (
                      <span className="details-metric__original-price">
                        {formatPrice(originalPrice)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="details-metric">
                  <span className="details-metric__label">Remaining stock</span>
                  <strong
                    className={`details-metric__value${
                      availableQuantity === 0 ? ' details-metric__value--empty' : ''
                    }`}
                  >
                    {availableQuantity} of {listing.quantity} packages left
                  </strong>
                </div>

                <div className="details-metric details-metric--wide">
                  <span className="details-metric__label">Pickup window</span>
                  <strong className="details-metric__value">{pickupWindowText}</strong>
                </div>

                <div className="details-metric details-metric--wide">
                  <span className="details-metric__label">Pickup location</span>
                  <strong className="details-metric__value">{pickupLocation}</strong>
                </div>
              </div>

              {/* Dietary tags and allergen warnings (FR09) */}
              <div className="details-food-info">
                <div className="details-food-info__group">
                  <h2 className="details-food-info__heading">Dietary Tags</h2>
                  {dietaryTags.length > 0 ? (
                    <div className="details-tags">
                      {dietaryTags.map((tag) => (
                        <span key={tag} className="details-tag details-tag--dietary">
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="details-food-info__empty">No dietary tags specified.</p>
                  )}
                </div>

                <div className="details-food-info__group">
                  <h2 className="details-food-info__heading">Allergen Notice</h2>
                  {allergens.length > 0 ? (
                    <div className="details-allergen-box" role="note">
                      <span className="details-allergen-box__label">Contains:</span>
                      <div className="details-tags">
                        {allergens.map((allergen) => (
                          <span
                            key={allergen}
                            className="details-tag details-tag--allergen"
                          >
                            {allergen}
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="details-food-info__empty">No allergens listed for this batch.</p>
                  )}
                </div>
              </div>
            </div>
          </article>

          {/* Provider / Business Card */}
          <section className="card details-provider" aria-labelledby="provider-heading">
            <div className="details-provider__header">
              <div>
                <p className="page-eyebrow">Provided by</p>
                <h2 id="provider-heading" className="details-provider__name">
                  {businessName}
                </h2>
                {businessType && (
                  <p className="details-provider__meta">{businessType}</p>
                )}
              </div>

              <div className="details-provider__actions">
                <Link
                  to={`/users/${listing.providerId}`}
                  className="btn btn--secondary"
                >
                  View Business Profile
                </Link>
                {/* Integration slot: Message Business button (Bonus 3) */}
              </div>
            </div>

            <dl className="details-provider__info">
              <div className="details-provider__row">
                <dt>Pickup counter</dt>
                <dd>{pickupLocation}</dd>
              </div>
              {businessAddress && (
                <div className="details-provider__row">
                  <dt>Business address</dt>
                  <dd>{businessAddress}</dd>
                </div>
              )}
              {openingHours && (
                <div className="details-provider__row">
                  <dt>Opening hours</dt>
                  <dd>{openingHours}</dd>
                </div>
              )}
            </dl>
          </section>

          {/* Reviews Summary Section (M03.03) */}
          <section className="card details-reviews" aria-labelledby="reviews-heading">
            <div className="details-reviews__header">
              <div>
                <h2 id="reviews-heading" className="details-reviews__title">
                  Customer Reviews
                </h2>
                <p className="details-reviews__subtitle">
                  Feedback from customers who rescued this surplus batch.
                </p>
              </div>

              {reviewCount > 0 && (
                <div className="details-reviews__score" aria-label={`Average rating ${averageRating.toFixed(1)} out of 5`}>
                  <span className="details-reviews__avg">
                    {averageRating.toFixed(1)} / 5
                  </span>
                  <span className="details-reviews__stars" aria-hidden="true">
                    {renderStars(averageRating)}
                  </span>
                  <span className="details-reviews__count">
                    {reviewCount} {reviewCount === 1 ? 'review' : 'reviews'}
                  </span>
                </div>
              )}
            </div>

            {reviewCount === 0 ? (
              <EmptyState
                compact
                icon="★"
                title="No reviews yet"
                description="Reviews will appear here after customers complete a pickup for this batch."
              />
            ) : (
              <ul className="details-reviews__list">
                {reviews.map((review) => (
                  <li key={review.id} className="details-review-item">
                    <div className="details-review-item__top">
                      <strong className="details-review-item__author">
                        {userNamesById[review.authorId] || review.authorId}
                      </strong>
                      <span className="details-review-item__rating">
                        <span aria-hidden="true">{renderStars(review.rating)}</span>{' '}
                        <span>{review.rating}/5</span>
                      </span>
                    </div>
                    {review.comment && (
                      <p className="details-review-item__comment">{review.comment}</p>
                    )}
                    <time
                      className="details-review-item__date"
                      dateTime={review.createdAt}
                    >
                      {formatDateTime(review.createdAt)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right column: Reservation Request Form + future Waitlist slot */}
        <aside className="details-sidebar">
          <ReservationRequestForm
            key={`${listing.id}-${currentUser?.id || 'guest'}`}
            listing={listing}
            pickupWindow={pickupWindow}
            initialQuantity={prefillQuantity}
            onReservationCreated={handleReservationCreated}
          />

          {/* Integration slot: Waitlist button when sold out (Bonus 2) */}
          <div className="details-sidebar__slot" data-slot="waitlist-action" />
        </aside>
      </div>
    </section>
  );
}

export default ListingDetailsPage;
