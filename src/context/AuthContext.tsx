'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { AdminUser, UserRole } from '@/lib/types';
import { useToast } from './ToastContext';

type SessionUser = Omit<AdminUser, 'createdAt'>;

interface AuthContextType {
  user: SessionUser | null;
  isAuthenticated: boolean;
  /** True until the server has said whether someone is signed in. */
  isCheckingSession: boolean;
  isSuperAdmin: boolean;
  usersList: AdminUser[];
  isLoadingUsers: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  /** Reads the signed-in account again, after something about it changed on the server. */
  refreshUser: () => Promise<void>;
  /** A Lab Member needs only a name and an email. */
  addAdminUser: (newUser: { name: string; email: string; role: UserRole; username?: string; password?: string }) => Promise<boolean>;
  updateAdminUser: (userId: string, updatedFields: { name?: string; email?: string; role?: UserRole; personId?: string | null; password?: string }) => Promise<boolean>;
  removeAdminUser: (userId: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  isAuthenticated: false,
  isCheckingSession: true,
  isSuperAdmin: false,
  usersList: [],
  isLoadingUsers: false,
  login: async () => false,
  logout: async () => {},
  refreshUser: async () => {},
  addAdminUser: async () => false,
  updateAdminUser: async () => false,
  removeAdminUser: async () => false
});

// The session lives in an httpOnly cookie, which the browser sends with each request.
async function callApi(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {})
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

const messageOf = (err: unknown) => (err instanceof Error ? err.message : 'Request failed');

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [usersList, setUsersList] = useState<AdminUser[]>([]);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const { toast } = useToast();
  const isAdminPage = !!usePathname()?.startsWith('/admin');

  useEffect(() => {
    // Earlier versions kept admin accounts and tokens in browser storage.
    try {
      localStorage.removeItem('edgesys-admin-users-v1');
      sessionStorage.removeItem('edgesys-admin-jwt-token');
    } catch {}
  }, []);

  useEffect(() => {
    if (!isAdminPage) return;
    callApi('/api/auth/me', 'GET')
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setIsCheckingSession(false));
  }, [isAdminPage]);

  const refreshUser = useCallback(async () => {
    setUser((await callApi('/api/auth/me', 'GET')).user);
  }, []);

  const isSuperAdmin = user?.role === 'superadmin';

  useEffect(() => {
    if (!isSuperAdmin) {
      setUsersList([]);
      return;
    }
    setIsLoadingUsers(true);
    callApi('/api/auth/users', 'GET')
      .then((data) => setUsersList(data.users))
      .catch((err) => toast(messageOf(err)))
      .finally(() => setIsLoadingUsers(false));
  }, [isSuperAdmin, toast]);

  const login = useCallback(
    async (username: string, password: string) => {
      try {
        const data = await callApi('/api/auth/login', 'POST', { username, password });
        setUser(data.user);
        toast(`Welcome back, ${data.user.name}`);
        return true;
      } catch (err) {
        toast(messageOf(err));
        return false;
      }
    },
    [toast]
  );

  const logout = useCallback(async () => {
    try {
      await callApi('/api/auth/logout', 'POST');
      setUser(null);
      toast('Signed out successfully');
    } catch {
      toast('Could not sign out. Please try again.');
    }
  }, [toast]);

  const addAdminUser = useCallback<AuthContextType['addAdminUser']>(
    async (newUser) => {
      try {
        const data = await callApi('/api/auth/users', 'POST', newUser);
        setUsersList((prev) => [...prev, data.user]);
        toast(
          data.welcomeEmailSent === undefined
            ? `User ${data.user.username} created successfully`
            : data.welcomeEmailSent
              ? `${data.user.name} added. A welcome email is on its way to ${data.user.email}`
              : `${data.user.name} added, but the welcome email could not be sent. They can choose a password with "Forgot password?" once email works, or you can set one under Edit.`
        );
        return true;
      } catch (err) {
        toast(messageOf(err));
        return false;
      }
    },
    [toast]
  );

  const updateAdminUser = useCallback<AuthContextType['updateAdminUser']>(
    async (userId, updatedFields) => {
      try {
        const data = await callApi('/api/auth/users', 'PUT', { id: userId, ...updatedFields });
        setUsersList((prev) => prev.map((u) => (u.id === userId ? data.user : u)));
        setUser((prev) => (prev?.id === userId ? data.user : prev));
        toast('User updated successfully');
        return true;
      } catch (err) {
        toast(messageOf(err));
        return false;
      }
    },
    [toast]
  );

  const removeAdminUser = useCallback<AuthContextType['removeAdminUser']>(
    async (userId) => {
      try {
        await callApi('/api/auth/users', 'DELETE', { id: userId });
        setUsersList((prev) => prev.filter((u) => u.id !== userId));
        toast('User removed successfully');
        return true;
      } catch (err) {
        toast(messageOf(err));
        return false;
      }
    },
    [toast]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isCheckingSession,
        isSuperAdmin,
        usersList,
        isLoadingUsers,
        login,
        logout,
        refreshUser,
        addAdminUser,
        updateAdminUser,
        removeAdminUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
