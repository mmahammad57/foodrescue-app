import { useParams } from 'react-router-dom';
import { PagePlaceholder } from './PagePlaceholder';

export function ListingFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);

  return (
    <PagePlaceholder
      routeHint={isEditing ? `Route: /provider/edit/${id}` : 'Route: /provider/new'}
      title={isEditing ? 'Edit Surplus Batch' : 'Create Surplus Batch'}
      description={
        isEditing
          ? 'Update batch title, pricing, allergens, dietary tags, and pickup window.'
          : 'Publish a new surplus food batch with discounted pricing and pickup window.'
      }
    />
  );
}

export default ListingFormPage;
