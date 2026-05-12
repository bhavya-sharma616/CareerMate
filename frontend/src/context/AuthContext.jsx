import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

import api from '../utils/api';

const AuthContext =
  createContext();

export const AuthProvider = ({
  children,
}) => {
  const [user, setUser] =
    useState(null);

  const [loading, setLoading] =
    useState(true);

  /**
   * Restore login after refresh
   */
  useEffect(() => {
    const restoreAuth =
      async () => {
        try {
          const token =
            localStorage.getItem(
              'token'
            );

          /**
           * No token
           */
          if (!token) {
            setLoading(false);
            return;
          }

          /**
           * Set auth header
           */
          api.defaults.headers.common[
            'Authorization'
          ] = `Bearer ${token}`;

          /**
           * Fetch current user
           */
          const res = await api.get(
            '/auth/me'
          );

          setUser(res.data.user || res.data);
        } catch (error) {
          console.error(
            'AUTH RESTORE FAILED:',
            error
          );

          /**
           * Invalid token
           */
          localStorage.removeItem(
            'token'
          );

          delete api.defaults.headers
            .common['Authorization'];

          setUser(null);
        } finally {
          setLoading(false);
        }
      };

    restoreAuth();
  }, []);

  /**
   * Login
   */
  const login = (
    token,
    userData
  ) => {
    localStorage.setItem(
      'token',
      token
    );

    api.defaults.headers.common[
      'Authorization'
    ] = `Bearer ${token}`;

    setUser(userData.user || userData);
  };

  /**
   * Logout
   */
  const logout = () => {
    localStorage.removeItem(
      'token'
    );

    delete api.defaults.headers
      .common['Authorization'];

    setUser(null);
  };

  /**
   * Update user
   */
  const updateUser = (
    updatedUser
  ) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () =>
  useContext(AuthContext);