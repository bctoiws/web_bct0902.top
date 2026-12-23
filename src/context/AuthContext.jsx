import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from '../firebase';

export const ADMIN_EMAIL = 'buicongtoi01@gmail.com';

const AuthContext = createContext({
  currentUser: null,
  isAdmin: false,
  authLoading: true,
  logout: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user && user.email?.toLowerCase() === ADMIN_EMAIL) {
        setCurrentUser(user);
        setIsAdmin(true);
      } else {
        if (user) {
          await signOut(auth).catch(() => {});
        }
        setCurrentUser(null);
        setIsAdmin(false);
      }
      setAuthLoading(false);
    });

    return unsubscribe;
  }, []);

  const logout = async () => {
    await signOut(auth);
    setCurrentUser(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider value={{ currentUser, isAdmin, authLoading, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
