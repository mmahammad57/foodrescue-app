import { useFavourites } from '../../hooks/useFavourites';
import { useUser } from '../../hooks/useUser';
import './Favourites.css';

export function FavouriteButton({ listing }) {
  const { isCustomer } = useUser();
  const { isFavourite, toggleFavourite } = useFavourites();
  const saved = isFavourite(listing.id);
  if (!isCustomer) return null;

  const label = saved ? 'Remove from favourites' : 'Add to favourites';

  return (
    <button
      type="button"
      className={`favourite-button${saved ? ' favourite-button--saved' : ''}`}
      aria-pressed={saved}
      aria-label={`${label}: ${listing.title || listing.id}`}
      title={label}
      onClick={() => toggleFavourite(listing)}
    >
      <span aria-hidden="true">{saved ? '♥' : '♡'}</span>
    </button>
  );
}
