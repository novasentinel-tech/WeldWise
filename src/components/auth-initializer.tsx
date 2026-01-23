'use client';
import { useEffect } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useRouter, usePathname } from 'next/navigation';

function AuthInitializer() {
  const router = useRouter();
  const pathname = usePathname();
  const initializeAuth = useAuthStore(s => s.initializeAuth);
  
  useEffect(() => {
    // The initializeAuth function sets up the onAuthStateChanged listener
    // and returns the unsubscribe function for cleanup.
    const routerForAuth = {
      replace: router.replace,
      push: router.push,
      pathname: pathname,
    };
    const unsubscribe = initializeAuth(routerForAuth);

    // Cleanup subscription on unmount
    return () => unsubscribe();
    
    // We only want this to run once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initializeAuth]);

  return null;
}

export default AuthInitializer;
