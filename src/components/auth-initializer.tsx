'use client';
import { useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useRouter, usePathname } from 'next/navigation';

function AuthInitializer() {
  const router = useRouter();
  const pathname = usePathname();
  const checkUserSession = useAuthStore(s => s.checkUserSession);
  const initialized = useRef(false);

  useEffect(() => {
    // Prevent useEffect from running twice in strict mode
    if (!initialized.current) {
        checkUserSession(router, pathname);
        initialized.current = true;
    }
  }, [checkUserSession, router, pathname]);

  return null;
}

export default AuthInitializer;
