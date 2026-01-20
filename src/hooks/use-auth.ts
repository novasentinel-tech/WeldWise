'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { users } from '@/lib/data';
import type { User } from '@/lib/types';

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error('Failed to parse user from localStorage', error);
      localStorage.removeItem('user');
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(
    (username: string, pass: string): boolean => {
      const foundUser = users.find(
        (u) => u.username.toLowerCase() === username.toLowerCase() && u.password === pass
      );

      if (foundUser) {
        const userToStore = { ...foundUser };
        delete userToStore.password;
        localStorage.setItem('user', JSON.stringify(userToStore));
        setUser(userToStore);
        router.push('/dashboard');
        return true;
      }
      return false;
    },
    [router]
  );

  const logout = useCallback(() => {
    localStorage.removeItem('user');
    setUser(null);
    router.push('/login');
  }, [router]);

  return { user, login, logout, loading };
};
