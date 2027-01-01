import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="not-found" aria-labelledby="not-found-title">
      <div className="not-found__card card">
        <span className="not-found__code" aria-hidden="true">
          404
        </span>
        <h1 id="not-found-title" className="not-found__title">
          Page not found
        </h1>
        <p className="not-found__description">
          The page you are looking for doesn&apos;t exist or may have moved. Head back to
          Discover to browse available surplus food batches.
        </p>
        <div className="not-found__actions">
          <Link to="/" className="btn btn--primary">
            Back to Discover
          </Link>
        </div>
      </div>
    </section>
  );
}

export default NotFoundPage;
