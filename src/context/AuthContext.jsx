import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const computeIsSubscriptionActive = (userData) => {
  if (!userData) return false;
  if (userData.role === 'SUPER_ADMIN') return true;
  if (userData.subscription) {
    const sub = userData.subscription;
    const isDatePast = sub.endDate ? new Date(sub.endDate) < new Date() : false;
    if (sub.status === 'EXPIRED' || sub.isExpired === true || isDatePast) {
      return false;
    }
    if (sub.status === 'ACTIVE' && !isDatePast) {
      return true;
    }
  }
  return Boolean(userData.isSubscriptionActive);
};

export const AuthProvider = ({ children }) => {
  const [user, setUserState] = useState(() => {
    try {
      const token = localStorage.getItem('school_admin_token');
      const storedUser = localStorage.getItem('school_admin_user');
      if (token && storedUser) {
        const parsed = JSON.parse(storedUser);
        parsed.isSubscriptionActive = computeIsSubscriptionActive(parsed);
        return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return null;
  });
  const [loading, setLoading] = useState(false);

  const setUser = useCallback((newUser) => {
    setUserState((prev) => {
      const resolved = typeof newUser === 'function' ? newUser(prev) : newUser;
      if (resolved) {
        resolved.isSubscriptionActive = computeIsSubscriptionActive(resolved);
        try {
          localStorage.setItem('school_admin_user', JSON.stringify(resolved));
        } catch (e) {
          console.error(e);
        }
      } else {
        localStorage.removeItem('school_admin_user');
      }
      return resolved;
    });
  }, []);

  const updateSubscriptionState = useCallback((subscription, isSubActive) => {
    setUserState((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        subscription: subscription !== undefined ? subscription : prev.subscription,
      };
      updated.isSubscriptionActive =
        isSubActive !== undefined
          ? isSubActive
          : computeIsSubscriptionActive(updated);
      try {
        localStorage.setItem('school_admin_user', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  }, []);

  const updateSchoolInfo = useCallback((schoolData) => {
    if (!schoolData) return;
    setUserState((prev) => {
      if (!prev) return prev;
      const updated = {
        ...prev,
        school: {
          ...(prev.school || {}),
          ...schoolData,
        },
      };
      try {
        localStorage.setItem('school_admin_user', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('school_admin_token');
    if (!token) return null;
    try {
      const res = await api.get(`/auth/me?_t=${Date.now()}`);
      if (res.data.success && res.data.user) {
        const freshUser = res.data.user;
        freshUser.isSubscriptionActive = computeIsSubscriptionActive(freshUser);
        localStorage.setItem('school_admin_user', JSON.stringify(freshUser));
        setUserState(freshUser);
        return freshUser;
      }
    } catch (e) {
      if (e.response?.status === 401) {
        logout();
      }
    }
    return null;
  }, []);

  useEffect(() => {
    refreshUser();

    // Auto-refresh user when window regains focus (e.g. admin switches back from Super Admin tab)
    const handleFocus = () => {
      refreshUser();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refreshUser]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      const allowedRoles = ['PRINCIPAL', 'SCHOOL_ADMIN', 'SUPER_ADMIN', 'STAFF', 'TEACHER'];
      if (!allowedRoles.includes(res.data.user.role)) {
        throw new Error('Access denied. Valid school credentials required.');
      }
      const loggedInUser = res.data.user;
      loggedInUser.isSubscriptionActive = computeIsSubscriptionActive(loggedInUser);
      localStorage.setItem('school_admin_token', res.data.token);
      localStorage.setItem('school_admin_user', JSON.stringify(loggedInUser));
      setUserState(loggedInUser);
      return loggedInUser;
    }
  };

  const logout = () => {
    localStorage.removeItem('school_admin_token');
    localStorage.removeItem('school_admin_user');
    setUserState(null);
  };

  const isExpired = user ? !computeIsSubscriptionActive(user) : false;

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        updateSubscriptionState,
        updateSchoolInfo,
        isExpired,
        login,
        logout,
        refreshUser,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
