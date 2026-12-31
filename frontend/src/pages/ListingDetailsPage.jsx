import { useParams } from 'react-router-dom';
import { PagePlaceholder } from './PagePlaceholder';

export function ListingDetailsPage() {
  const { id } = useParams();

  return (
    <PagePlaceholder
      routeHint={`Route: /listings/${id || ':id'}`}
      title="Batch Details"
      description="Inspect surplus batch pricing, discount, allergens, pickup window availability, and reserve portions."
    />
  );
}

export default ListingDetailsPage;
