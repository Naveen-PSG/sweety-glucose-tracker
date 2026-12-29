import { createContext, useContext, useEffect, useState } from 'react';
import { api, loadSession, saveSession, SESSION_EXPIRED } from './api.js';

const AuthContext = createContext(null);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadSession()?.user ?? null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    function handleExpired() {
      saveSession(null);
      setUser(null);
      setNotice('Your session has expired. Please log in again.');
    }
    window.addEventListener(SESSION_EXPIRED, handleExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, handleExpired);
  }, []);

  function startSession(session) {
    saveSession(session);
    setUser(session.user);
    setNotice('');
  }

  async function login(email, password) {
    startSession(await api('/auth/login', { method: 'POST', body: { email, password } }));
  }

  async function register(name, email, password) {
    startSession(
      await api('/auth/register', { method: 'POST', body: { name, email, password } }),
    );
  }

  function logout() {
    saveSession(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, notice, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
