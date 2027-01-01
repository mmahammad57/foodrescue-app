import { useUser } from '../hooks/useUser';

export function PagePlaceholder({ title, description, routeHint }) {
  const { currentUser, isBusiness } = useUser();

  return (
    <section className="page-section">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">{routeHint}</p>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{description}</p>
        </div>
      </header>

      <div className="card placeholder-card">
        <p className="placeholder-card__note">
          This page shell is ready for feature implementation.
        </p>
        {currentUser && (
          <p className="placeholder-card__meta">
            Signed in as <strong>{currentUser.name}</strong> ({currentUser.id}) ·{' '}
            <span>{isBusiness ? 'Business' : 'Customer'}</span>
          </p>
        )}
      </div>
    </section>
  );
}

export default PagePlaceholder;
