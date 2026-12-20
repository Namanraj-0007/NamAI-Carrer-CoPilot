import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { AuthContext } from './AuthContextCore';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const endSession = useCallback(() => {
    try { if (user) localStorage.removeItem('namai_career_copilot_state_v2_'+user.id); }
    catch { /* Storage may be blocked by browser policy. */ }
    setUser(null);
  }, [user]);
  useEffect(() => {
    window.addEventListener('namai:auth-expired', endSession);
    return () => window.removeEventListener('namai:auth-expired', endSession);
  }, [endSession]);
  useEffect(() => {
    api.get('/auth/me')
      .then(({ data }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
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
    endSession();
  };

  const setAiConsent = async (consented) => {
    const { data } = await api.put('/auth/ai-consent', { consented });
    setUser(data.user);
    return data.user;
  };

  return <AuthContext.Provider value={{ user, loading, login, register, logout, endSession, setAiConsent }}>{children}</AuthContext.Provider>;
}

