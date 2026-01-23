'use client';
import { useEffect } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useRouter, usePathname } from 'next/navigation';

function AuthInitializer() {
  const router = useRouter();
  const pathname = usePathname();
  const initializeAuth = useAuthStore(s => s.initializeAuth);
  const user = useAuthStore(s => s.user);
  const isInitialized = useAuthStore(s => s.isInitialized);

  useEffect(() => {
    const unsubscribe = initializeAuth();
    // Cleanup subscription on unmount
    return () => unsubscribe();
    // We only want this to run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isInitialized) return;

    const isPublicPage = ['/login', '/register', '/forgot-password', '/'].includes(pathname);
    
    if (user && isPublicPage) {
        // User is logged in but on a public page, redirect to dashboard
        router.replace('/dashboard/projects');
    } else if (!user && !isPublicPage) {
        // User is not logged in and on a protected page, redirect to login
        router.replace('/login');
    }
    
  }, [user, isInitialized, pathname, router]);

  return null;
}

export default AuthInitializer;
