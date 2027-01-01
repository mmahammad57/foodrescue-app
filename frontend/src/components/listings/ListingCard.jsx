import { useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveImageUrl } from '../../api/listings';
import {
  calculateDiscountPercent,
  formatPickupWindow,
  formatPrice,
} from '../../utils/formatters';
import './ListingCard.css';

export function ListingCard({
  listing,
  categoryName = '',
  businessName = '',
  pickupWindow = null,
  actionSlot = null,
}) {
  const [imageFailed, setImageFailed] = useState(false);

  const attributes = listing.attributes || {};
  const originalPrice = attributes.originalPrice;
  const discountPercent = calculateDiscountPercent(originalPrice, listing.price);
  const dietaryTags = attributes.dietaryTags || [];
  const allergens = attributes.allergens || [];
  const pickupLocation = attributes.pickupLocation || 'Pickup location listed at checkout';

  const isExpired = Boolean(listing.expired);
  const isSoldOut = listing.availableQuantity === 0;
  const isUnavailable = isExpired || isSoldOut;

  const firstImage = listing.images?.[0];
  const imageUrl = !imageFailed ? resolveImageUrl(firstImage) : null;

  const pickupText =
    pickupWindow?.startAt && pickupWindow?.endAt
      ? formatPickupWindow(pickupWindow.startAt, pickupWindow.endAt)
      : 'See details for pickup window';

  return (
    <article className={`listing-card${isUnavailable ? ' listing-card--unavailable' : ''}`}>
      {/* Optional top-right slot (e.g. Favourite toggle) kept outside <Link> for valid HTML */}
      {actionSlot && <div className="listing-card__action-slot">{actionSlot}</div>}

      <Link to={`/listings/${listing.id}`} className="listing-card__link">
        <div className="listing-card__media">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={listing.title}
              className="listing-card__image"
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="listing-card__image-fallback" aria-hidden="true">
              <span>FR</span>
            </div>
          )}

          {/* Top-left discount & availability status badges */}
          <div className="listing-card__badges">
            {discountPercent > 0 && (
              <span className="listing-card__badge listing-card__badge--discount">
                -{discountPercent}%
              </span>
            )}
            {isExpired && (
              <span className="listing-card__badge listing-card__badge--expired">
                Expired
              </span>
            )}
            {isSoldOut && (
              <span className="listing-card__badge listing-card__badge--soldout">
                Sold Out
              </span>
            )}
          </div>
        </div>

        <div className="listing-card__body">
          <div className="listing-card__meta-top">
            {categoryName && (
              <span className="listing-card__category">{categoryName}</span>
            )}
            <span
              className={`listing-card__stock${
                isSoldOut ? ' listing-card__stock--empty' : ''
              }`}
            >
              {isSoldOut
                ? '0 left'
                : `${listing.availableQuantity} of ${listing.quantity} left`}
            </span>
          </div>

          <h2 className="listing-card__title">{listing.title}</h2>

          <p className="listing-card__business">
            {businessName || 'Local Food Partner'}
          </p>

          <dl className="listing-card__details">
            <div className="listing-card__detail-row">
              <dt>Pickup</dt>
              <dd>{pickupText}</dd>
            </div>
            <div className="listing-card__detail-row">
              <dt>Location</dt>
              <dd>{pickupLocation}</dd>
            </div>
          </dl>

          {/* Dietary tags and allergen info (FR09) */}
          {(dietaryTags.length > 0 || allergens.length > 0) && (
            <div className="listing-card__tags">
              {dietaryTags.map((tag) => (
                <span key={tag} className="listing-card__tag listing-card__tag--dietary">
                  {tag}
                </span>
              ))}
              {allergens.map((allergen) => (
                <span
                  key={allergen}
                  className="listing-card__tag listing-card__tag--allergen"
                >
                  Contains {allergen}
                </span>
              ))}
            </div>
          )}

          {/* Price comparison in AZN (FR01, FR02) */}
          <div className="listing-card__footer">
            <div className="listing-card__pricing">
              <span className="listing-card__price">
                {formatPrice(listing.price)}
              </span>
              {originalPrice > listing.price && (
                <span className="listing-card__original-price">
                  {formatPrice(originalPrice)}
                </span>
              )}
            </div>
            <span className="listing-card__cta">View batch →</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export default ListingCard;
