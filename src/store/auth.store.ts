'use client';

import { create } from 'zustand';
import { UserProfile } from '@/lib/types';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  sendPasswordResetEmail,
  User as FirebaseUser,
} from 'firebase/auth';
import { initializeFirebase } from '@/firebase/init';
import { useProjectStore } from './project.store';
import { useEquipmentStore } from './equipment.store';
import { usePartStore } from './part.store';
import { useJointStore } from './joint.store';
import { useUserStore } from './user.store';

const { firestore, auth } = initializeFirebase();

// Centralized function to fetch user profile
const fetchUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const userDocRef = doc(firestore, 'users', uid);
    const userDoc = await getDoc(userDocRef);
    if (userDoc.exists()) {
      return { id: userDoc.id, ...userDoc.data() } as UserProfile;
    }
    return null;
  } catch (error) {
    console.error("Error fetching user profile:", error);
    return null;
  }
};

const clearAllStores = () => {
    useProjectStore.getState().clear();
    useEquipmentStore.getState().clear();
    usePartStore.getState().clear();
    useJointStore.getState().clear();
    useUserStore.getState().clear();
}

interface AuthState {
  user: UserProfile | null;
  isInitialized: boolean;
  error: string | null;
  setError: (error: string | null) => void;
  initializeAuth: () => () => void;
  login: (email: string, password: string) => Promise<{ success: boolean, error?: string }>;
  signUp: (fullName: string, email: string, password: string, role: 'Admin' | 'Inspetor') => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isInitialized: false,
  error: null,
  setError: (error) => set({ error }),

  initializeAuth: () => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        let userProfile = await fetchUserProfile(firebaseUser.uid);

        // Account Healing: If a user is authenticated but has no profile, create one.
        // This fixes cases where the sign-up process was interrupted.
        if (!userProfile) {
          const email = firebaseUser.email;
          if (!email) {
            console.error("Authenticated user has no email. Cannot create profile. Signing out.");
            await signOut(auth);
            set({ user: null, isInitialized: true, error: "Usuário autenticado não possui e-mail." });
            return;
          }
          
          console.warn(`User profile for ${firebaseUser.uid} not found. Healing account.`);
          const ADMIN_EMAILS = ['joaop.rodriguesviana@gmail.com', 'cq01@deepsea-tech.com'];
          const finalRole = ADMIN_EMAILS.includes(email.trim().toLowerCase()) ? 'Admin' : 'Inspetor';

          const newProfileData: Omit<UserProfile, 'id'> = {
            fullName: firebaseUser.displayName || email.split('@')[0],
            email: email,
            username: email.split('@')[0],
            department: 'Controle de Qualidade',
            role: finalRole,
            lastLogin: Timestamp.now(),
          };

          try {
            await setDoc(doc(firestore, 'users', firebaseUser.uid), newProfileData);
            userProfile = { id: firebaseUser.uid, ...newProfileData };
          } catch (dbError) {
            console.error("CRITICAL: Failed to heal user account by creating profile.", dbError);
            await signOut(auth);
            set({ user: null, isInitialized: true, error: 'Falha crítica ao restaurar seu perfil. Contate o suporte.' });
            return;
          }
        }
        
        // Ensure admin role is always correctly set for admin emails
        const ADMIN_EMAILS = ['joaop.rodriguesviana@gmail.com', 'cq01@deepsea-tech.com'];
        if (userProfile.email && ADMIN_EMAILS.includes(userProfile.email.trim().toLowerCase()) && userProfile.role !== 'Admin') {
            userProfile.role = 'Admin';
            await setDoc(doc(firestore, 'users', userProfile.id), { role: 'Admin' }, { merge: true });
        }
        
        set({ user: userProfile, isInitialized: true, error: null });

      } else {
        // No user is signed in.
        set({ user: null, isInitialized: true });
      }
    });
  },

  login: async (email, password) => {
    set({ error: null });
    try {
      await signInWithEmailAndPassword(auth, email, password);
      // onAuthStateChanged will now reliably handle setting the user state, even for broken accounts.
      return { success: true };
    } catch (error: any) {
      let message = 'Ocorreu um erro ao tentar fazer login.';
       if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found') {
          message = 'Credenciais inválidas. Verifique o e-mail e a senha.';
      }
      set({ error: message });
      return { success: false, error: message };
    }
  },

  signUp: async (fullName, email, password, role) => {
    set({ error: null });
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const { user: firebaseUser } = userCredential;

        const ADMIN_EMAILS = ['joaop.rodriguesviana@gmail.com', 'cq01@deepsea-tech.com'];
        const finalRole = ADMIN_EMAILS.includes(email.trim().toLowerCase()) ? 'Admin' : role;
        
        const newUserProfile: Omit<UserProfile, 'id'> = {
            fullName,
            email: firebaseUser.email!,
            username: firebaseUser.email!.split('@')[0],
            department: 'Controle de Qualidade',
            role: finalRole,
            lastLogin: Timestamp.now(),
        };
        
        await setDoc(doc(firestore, 'users', firebaseUser.uid), newUserProfile);
        // onAuthStateChanged will handle the rest
        return { success: true };
    } catch (error: any) {
        let message = 'Falha ao registrar.';
        if (error.code === 'auth/email-already-in-use') {
            message = 'Este e-mail já está em uso.';
        }
        set({ error: message });
        return { success: false, error: message };
    }
  },

  sendPasswordReset: async (email) => {
    set({ error: null });
    try {
      await sendPasswordResetEmail(auth, email);
      return { success: true };
    } catch (error: any) {
      let message = 'Ocorreu um erro ao tentar redefinir a senha.';
      if (error.code === 'auth/user-not-found') {
        message = 'Nenhum usuário encontrado com este e-mail.';
      }
      return { success: false, error: message };
    }
  },

  logout: async () => {
    await signOut(auth);
    clearAllStores();
    set({ user: null }); // onAuthStateChanged will also fire, but we clear it immediately
  },
}));
