import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import './Layout.css';

export function Layout() {
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="app-main">
        <Outlet />
      </main>
      <footer className="app-footer">
        <div className="app-footer__inner">
          <span>FoodRescue — Surplus Food Marketplace</span>
          <span>INFT 2302 · Local Coursework Demo</span>
        </div>
      </footer>
    </div>
  );
}

export default Layout;
