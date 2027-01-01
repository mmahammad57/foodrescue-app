import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiGet, fetchAllPages, setActiveUserId } from '../api/client';
import { UserContext } from './userContextValue';

const STORAGE_KEY = 'foodrescue_selected_user_id';

function readStoredUserId() {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredUserId(userId) {
  try {
    if (userId) {
      window.localStorage.setItem(STORAGE_KEY, userId);
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function UserProvider({ children }) {
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(() => {
    const saved = readStoredUserId();
    setActiveUserId(saved);
    return saved;
  });
  const [activeProfile, setActiveProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const applyFetchedUsers = useCallback((fetchedUsers) => {
    setUsers(fetchedUsers);
    setSelectedUserId((prevId) => {
      const storedId = prevId || readStoredUserId();
      const isValid = fetchedUsers.some((user) => user.id === storedId);
      const nextId = isValid ? storedId : fetchedUsers[0]?.id || null;

      setActiveUserId(nextId);
      writeStoredUserId(nextId);
      return nextId;
    });
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    fetchAllPages('/users', { signal: controller.signal })
      .then((fetchedUsers) => {
        applyFetchedUsers(fetchedUsers);
        setError(null);
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setError(err instanceof Error ? err : new Error('Failed to load users.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [applyFetchedUsers]);

  // Keep API client X-User-Id header synchronized and fetch private /users/me details
  useEffect(() => {
    setActiveUserId(selectedUserId);
    writeStoredUserId(selectedUserId);

    if (!selectedUserId) {
      return undefined;
    }

    const controller = new AbortController();

    apiGet('/users/me', { userId: selectedUserId, signal: controller.signal })
      .then((result) => {
        if (result?.data) {
          setActiveProfile(result.data);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          setActiveProfile(null);
        }
      });

    return () => controller.abort();
  }, [selectedUserId]);

  const selectUser = useCallback((userId) => {
    setActiveUserId(userId);
    writeStoredUserId(userId);
    setSelectedUserId(userId);
  }, []);

  const refreshUsers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const fetchedUsers = await fetchAllPages('/users');
      applyFetchedUsers(fetchedUsers);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, [applyFetchedUsers]);

  const currentUser = useMemo(() => {
    if (!selectedUserId) return null;
    if (activeProfile && activeProfile.id === selectedUserId) {
      return activeProfile;
    }
    return users.find((user) => user.id === selectedUserId) || null;
  }, [activeProfile, selectedUserId, users]);

  const isBusiness = Boolean(currentUser?.roles?.includes('provider'));
  const isCustomer = Boolean(currentUser) && !isBusiness;

  const value = useMemo(
    () => ({
      users,
      currentUser,
      selectedUserId,
      selectUser,
      refreshUsers,
      loading,
      error,
      isBusiness,
      isCustomer,
    }),
    [
      users,
      currentUser,
      selectedUserId,
      selectUser,
      refreshUsers,
      loading,
      error,
      isBusiness,
      isCustomer,
    ]
  );

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}
