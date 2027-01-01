import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useUser } from '../../hooks/useUser';
import './Navbar.css';

function getRoleLabel(user) {
  return user?.roles?.includes('provider') ? 'Business' : 'Customer';
}

export function Navbar() {
  const {
    users,
    currentUser,
    selectUser,
    loading,
    error,
    isBusiness,
    isCustomer,
  } = useUser();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { to: '/', label: 'Discover', end: true },
    ...(isCustomer
      ? [
          { to: '/favourites', label: 'Favourites' },
          { to: '/pickup-planner', label: 'Pickup Planner' },
          { to: '/waitlist', label: 'Waitlist' },
        ]
      : []),
    ...(isBusiness ? [{ to: '/provider', label: 'My Batches' }] : []),
    { to: '/dashboard', label: 'Dashboard' },
    { to: '/transactions', label: 'Transactions' },
    { to: '/messages', label: 'Messages' },
    { to: '/profile', label: 'Profile' },
  ];

  const handleUserChange = (event) => {
    selectUser(event.target.value);
  };

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <div className="navbar__brand-row">
          <Link to="/" className="navbar__brand" onClick={() => setMenuOpen(false)}>
            <span className="navbar__brand-mark" aria-hidden="true">
              FR
            </span>
            <span>FoodRescue</span>
          </Link>

          <button
            type="button"
            className="navbar__toggle"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>

        <nav
          id="primary-navigation"
          aria-label="Primary navigation"
          className={`navbar__nav${menuOpen ? ' navbar__nav--open' : ''}`}
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `navbar__link${isActive ? ' navbar__link--active' : ''}`
              }
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="navbar__switcher">
          {loading && !users.length ? (
            <span className="navbar__status-pill">Loading users...</span>
          ) : error && !users.length ? (
            <span className="navbar__status-pill navbar__status-pill--error">
              API offline
            </span>
          ) : (
            <>
              <label htmlFor="account-switcher" className="navbar__switcher-label">
                Switch active account
              </label>
              <select
                id="account-switcher"
                className="navbar__select"
                value={currentUser?.id || ''}
                onChange={handleUserChange}
                aria-label="Switch active account"
              >
                {users.map((user) => {
                  const roleLabel = getRoleLabel(user);
                  const businessSuffix = user.attributes?.businessName
                    ? ` · ${user.attributes.businessName}`
                    : '';
                  return (
                    <option key={user.id} value={user.id}>
                      {user.name} [{roleLabel}
                      {businessSuffix}]
                    </option>
                  );
                })}
              </select>
              {currentUser && (
                <span
                  className={`navbar__role-badge ${
                    isBusiness
                      ? 'navbar__role-badge--business'
                      : 'navbar__role-badge--customer'
                  }`}
                >
                  {isBusiness ? 'Business' : 'Customer'}
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
