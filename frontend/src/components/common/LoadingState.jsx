import './StatusStates.css';

export function LoadingState({ message = 'Loading...', compact = false }) {
  return (
    <div
      className={`status-state${compact ? ' status-state--compact' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className="status-state__spinner" aria-hidden="true" />
      <p className="status-state__description">{message}</p>
    </div>
  );
}

export default LoadingState;
