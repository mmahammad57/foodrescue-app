import { useParams } from 'react-router-dom';
import { PagePlaceholder } from './PagePlaceholder';

export function PublicProfilePage() {
  const { id } = useParams();

  return (
    <PagePlaceholder
      routeHint={`Route: /users/${id || ':id'}`}
      title="Public Profile"
      description="View public provider or community member details, active surplus batches, and reviews."
    />
  );
}

export default PublicProfilePage;
