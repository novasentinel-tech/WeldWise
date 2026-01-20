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
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { doc, setDoc, Timestamp } from 'firebase/firestore';
import type { UserProfile } from '@/lib/types';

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
    async (email: string, pass: string): Promise<{success: boolean, error?: string}> => {
      try {
        await signInWithEmailAndPassword(auth, email, pass);
        router.push('/dashboard');
        return { success: true };
      } catch (error) {
        return { success: false, error: 'Credenciais inválidas. Verifique o e-mail e a senha.' };
      }
    },
    [auth, router]
  );

  const signUp = useCallback(
    async (fullName: string, email: string, pass: string): Promise<{success: boolean, error?: string}> => {
      if (!firestore) return {success: false, error: 'Firestore não está disponível'};
      try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
        const createdUser = userCredential.user;

        const newUserProfile: UserProfile = {
          id: createdUser.uid,
          fullName,
          email,
          username: email.split('@')[0], // Simple username generation from email
          department: 'Controle de Qualidade', // Default value for new users
          role: 'Inspetor', // Default role for new users
          lastLogin: Timestamp.now(),
        };

        // Create the user document in Firestore
        await setDoc(doc(firestore, 'users', createdUser.uid), newUserProfile);
        
        router.push('/dashboard');
        return { success: true };
      } catch (error: any) {
        if (error.code === 'auth/email-already-in-use') {
          return { success: false, error: 'Este e-mail já está em uso por outra conta.' };
        }
        return { success: false, error: 'Falha ao registrar. Verifique os dados e tente novamente.' };
      }
    },
    [auth, firestore, router]
  );

  const logout = useCallback(async () => {
    if (auth) {
      await signOut(auth);
      router.push('/login');
    }
  }, [auth, router]);

  const loading = isUserLoading || (!!firebaseUser && isProfileLoading);
  
  const user = firebaseUser
    ? {
        ...firebaseUser, // Base properties from auth
        ...(userProfile || {} as UserProfile), // Properties from firestore profile, may be empty object
        id: firebaseUser.uid, // Ensure ID is always the auth UID
      }
    : null;


  return { user, login, logout, signUp, loading };
};
