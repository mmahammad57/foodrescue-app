import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { UserProvider } from './context/UserContext';
import { FavouritesProvider } from './context/FavouritesContext';
import { Layout } from './components/layout/Layout';
import { DiscoveryPage } from './pages/DiscoveryPage';
import { ListingDetailsPage } from './pages/ListingDetailsPage';
import { ProfilePage } from './pages/ProfilePage';
import { PublicProfilePage } from './pages/PublicProfilePage';
import { FavouritesPage } from './pages/FavouritesPage';
import { ProviderManagementPage } from './pages/ProviderManagementPage';
import { ListingFormPage } from './pages/ListingFormPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { TransactionDetailsPage } from './pages/TransactionDetailsPage';
import { DashboardPage } from './pages/DashboardPage';
import { PickupPlannerPage } from './pages/PickupPlannerPage';
import { WaitlistPage } from './pages/WaitlistPage';
import { MessagesPage } from './pages/MessagesPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <UserProvider>
      <FavouritesProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<DiscoveryPage />} />
              <Route path="/listings/:id" element={<ListingDetailsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/users/:id" element={<PublicProfilePage />} />
              <Route path="/favourites" element={<FavouritesPage />} />
              <Route path="/provider" element={<ProviderManagementPage />} />
              <Route path="/provider/new" element={<ListingFormPage />} />
              <Route path="/provider/edit/:id" element={<ListingFormPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/transactions/:id" element={<TransactionDetailsPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/pickup-planner" element={<PickupPlannerPage />} />
              <Route path="/waitlist" element={<WaitlistPage />} />
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </FavouritesProvider>
    </UserProvider>
  );
}

export default App;
