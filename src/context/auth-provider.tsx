'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useFirestore } from '@/firebase';
import { collection, query, where, getDocs, addDoc, doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import type { UserProfile } from '@/lib/types';
import { Loader2 } from 'lucide-react';
import { Icons } from '@/components/icons';
import { Skeleton } from '@/components/ui/skeleton';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean, error?: string }>;
  logout: () => void;
  signUp: (fullName: string, email: string, password: string) => Promise<{ success: boolean, error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const firestore = useFirestore();
  const router = useRouter();
  const pathname = usePathname();

  const isPublicPage = pathname === '/login' || pathname === '/register' || pathname === '/';

  useEffect(() => {
    const checkUserSession = async () => {
      // No need to check session if we are on a public page
      if (isPublicPage) {
        setLoading(false);
        return;
      }

      if (!firestore) {
          setLoading(false);
          return;
      };
      const userId = localStorage.getItem('userId');
      if (userId) {
        try {
            const userDocRef = doc(firestore, 'users', userId);
            const userDoc = await getDoc(userDocRef);
            if (userDoc.exists()) {
              setUser(userDoc.data() as UserProfile);
            } else {
              // User ID in local storage is invalid
              localStorage.removeItem('userId');
              router.push('/login');
            }
        } catch (error) {
            console.error("Error fetching user session:", error);
            localStorage.removeItem('userId');
            router.push('/login');
        }
      } else {
          router.push('/login');
      }
      setLoading(false);
    };
    checkUserSession();
  }, [firestore, router, pathname, isPublicPage]);
  
  const login = useCallback(async (email: string, password: string) => {
    if (!firestore) return { success: false, error: 'Firestore não disponível' };
    setLoading(true);
    const usersRef = collection(firestore, "users");
    const q = query(usersRef, where("email", "==", email));
    
    try {
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
            setLoading(false);
            return { success: false, error: 'Usuário não encontrado.' };
        }
        
        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data() as UserProfile;
        
        if (userData.password !== password) {
            setLoading(false);
            return { success: false, error: 'Senha incorreta.' };
        }
        
        setUser(userData);
        localStorage.setItem('userId', userData.id);
        router.push('/dashboard');
        setLoading(false);
        return { success: true };
    } catch (error) {
        setLoading(false);
        return { success: false, error: 'Ocorreu um erro ao tentar fazer login.' };
    }
  }, [firestore, router]);

  const signUp = useCallback(async (fullName: string, email: string, password: string) => {
    if (!firestore) return { success: false, error: 'Firestore não disponível' };
    setLoading(true);

    // Check if user already exists
    const usersRef = collection(firestore, "users");
    const q = query(usersRef, where("email", "==", email));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
        setLoading(false);
        return { success: false, error: 'Este e-mail já está em uso.' };
    }
    
    try {
        const docRef = doc(collection(firestore, "users")); // Create a ref with a new ID

        const newUserProfile: UserProfile = {
            id: docRef.id,
            fullName,
            email,
            password,
            username: email.split('@')[0],
            department: 'Controle de Qualidade',
            role: 'Inspetor',
            lastLogin: Timestamp.now(),
        };

        await setDoc(docRef, newUserProfile);
        
        setUser(newUserProfile);
        localStorage.setItem('userId', docRef.id);
        
        router.push('/dashboard');
        setLoading(false);
        return { success: true };
    } catch (error) {
        setLoading(false);
        console.error("Sign up error: ", error);
        return { success: false, error: 'Falha ao registrar.' };
    }
  }, [firestore, router]);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('userId');
    router.push('/login');
  }, [router]);

  // Shows a loading skeleton for protected pages while session is verified
  if (loading && !isPublicPage) {
     return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="flex flex-col items-center gap-4">
            <Icons.logo />
            <Skeleton className="h-8 w-48" />
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, signUp }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
