'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
  useUser as useFirebaseUser, 
  useAuth as useFirebaseAuth, 
  useFirestore,
  useDoc,
  useMemoFirebase,
} from '@/firebase';
import { 
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc } from 'firebase/firestore';
import type { UserProfile } from '@/lib/types';
import { users as staticUsers } from '@/lib/data'; // for email mapping

export const useAuth = () => {
  const { user: firebaseUser, isUserLoading } = useFirebaseUser();
  const auth = useFirebaseAuth();
  const firestore = useFirestore();
  const router = useRouter();

  const userDocRef = useMemoFirebase(() => 
    firestore && firebaseUser ? doc(firestore, 'users', firebaseUser.uid) : null
  , [firestore, firebaseUser]);
  
  const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userDocRef);

  const login = useCallback(
    async (username: string, pass: string): Promise<boolean> => {
      const staticUser = staticUsers.find(
        (u) => u.username.toLowerCase() === username.toLowerCase()
      );

      if (!staticUser || !staticUser.email) {
        return false;
      }

      try {
        await signInWithEmailAndPassword(auth, staticUser.email, pass);
        router.push('/dashboard');
        return true;
      } catch (error) {
        console.error('Firebase login error:', error);
        return false;
      }
    },
    [auth, router]
  );

  const logout = useCallback(async () => {
    if (auth) {
      await signOut(auth);
      router.push('/login');
    }
  }, [auth, router]);

  const loading = isUserLoading || isProfileLoading;
  
  const user = userProfile ? {
      ...userProfile,
      ...firebaseUser
  } : null;

  return { user, login, logout, loading };
};
