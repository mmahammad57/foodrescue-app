import { useParams } from 'react-router-dom';
import { PagePlaceholder } from './PagePlaceholder';

export function TransactionDetailsPage() {
  const { id } = useParams();

  return (
    <PagePlaceholder
      routeHint={`Route: /transactions/${id || ':id'}`}
      title="Transaction Details"
      description="Review locked pricing, pickup window details, status timeline, and available workflow actions."
    />
  );
}

export default TransactionDetailsPage;
