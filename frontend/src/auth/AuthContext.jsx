import { useEffect, useState } from 'react';
import api from '../services/api';
import { AuthContext } from './AuthContextCore';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleExpiredSession = () => setUser(null);
    window.addEventListener('namai:auth-expired', handleExpiredSession);
    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
    return () => window.removeEventListener('namai:auth-expired', handleExpiredSession);
  }, []);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    setUser(data.user);
    return data.user;
  };

  const register = async (account) => {
    const { data } = await api.post('/auth/register', account);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    await api.post('/auth/logout');
    setUser(null);
  };

  const setAiConsent = async (consented) => {
    const { data } = await api.put('/auth/ai-consent', { consented });
    setUser(data.user);
    return data.user;
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout, setAiConsent }}>{children}</AuthContext.Provider>;
}

