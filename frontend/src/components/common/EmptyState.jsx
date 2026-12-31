import { isValidElement } from 'react';
import { Link } from 'react-router-dom';
import './StatusStates.css';

export function EmptyState({
  title = 'Nothing here yet',
  description = 'There are no items to display right now.',
  icon = '🌿',
  action = null,
  compact = false,
}) {
  let actionNode = null;

  if (isValidElement(action)) {
    actionNode = action;
  } else if (action && typeof action === 'object' && action.label) {
    if (action.to) {
      actionNode = (
        <Link to={action.to} className="btn btn--primary">
          {action.label}
        </Link>
      );
    } else if (typeof action.onClick === 'function') {
      actionNode = (
        <button type="button" className="btn btn--primary" onClick={action.onClick}>
          {action.label}
        </button>
      );
    }
  }

  return (
    <div className={`status-state${compact ? ' status-state--compact' : ''}`}>
      <span className="status-state__icon status-state__icon--empty" aria-hidden="true">
        {icon}
      </span>
      <h2 className="status-state__title">{title}</h2>
      {description && <p className="status-state__description">{description}</p>}
      {actionNode && <div className="status-state__actions">{actionNode}</div>}
    </div>
  );
}

export default EmptyState;
