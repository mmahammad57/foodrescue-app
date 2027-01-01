import './StatusStates.css';

export function ErrorState({
  title = 'Something went wrong',
  message = 'An unexpected error occurred while loading data.',
  onRetry,
  retryLabel = 'Try again',
  compact = false,
}) {
  return (
    <div
      className={`status-state status-state--error${compact ? ' status-state--compact' : ''}`}
      role="alert"
    >
      <span className="status-state__icon status-state__icon--error" aria-hidden="true">
        !
      </span>
      <h2 className="status-state__title">{title}</h2>
      <p className="status-state__description">{message}</p>
      {typeof onRetry === 'function' && (
        <div className="status-state__actions">
          <button type="button" className="btn btn--primary" onClick={onRetry}>
            {retryLabel}
          </button>
        </div>
      )}
    </div>
  );
}

export default ErrorState;
