import React, { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('lf_token'));
  const [loading, setLoading] = useState(true);

  const logout = () => {
    localStorage.removeItem('lf_token');
    localStorage.removeItem('lf_remember');
    sessionStorage.removeItem('lf_token');
    setToken(null);
    setUser(null);
  };

  useEffect(() => {
    const checkSession = async () => {
      const activeToken = localStorage.getItem('lf_token') || sessionStorage.getItem('lf_token');

      if (!activeToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch('/api/auth/session', {
          headers: {
            Authorization: `Bearer ${activeToken}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || 'Session expired.');
        }

        setUser(data.user);
        setToken(activeToken);
      } catch (err) {
        console.error('Session validation error:', err);
        logout();
      } finally {
        setLoading(false);
      }
    };

    checkSession();
  }, []);

  const login = async (email, password, rememberMe = false) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, rememberMe }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Authentication credentials rejected.');
    }

    localStorage.setItem('lf_token', data.token);
    sessionStorage.setItem('lf_token', data.token);

    if (rememberMe) {
      localStorage.setItem('lf_remember', 'true');
    } else {
      localStorage.removeItem('lf_remember');
    }

    setToken(data.token);
    setUser(data.user);

    return data.user;
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);