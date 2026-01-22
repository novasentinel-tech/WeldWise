import { create } from 'zustand';
import { UserProfile } from '@/lib/types';
import { collection, query, where, getDocs, doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/init';
import { useProjectStore } from './project.store';
import { useEquipmentStore } from './equipment.store';
import { usePartStore } from './part.store';
import { useJointStore } from './joint.store';
import { useUserStore } from './user.store';

const { firestore } = initializeFirebase();

interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  isInitialized: boolean;
  setUser: (user: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  checkUserSession: (router: any, pathname: string) => Promise<void>;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (fullName: string, email: string, password: string, role: 'Admin' | 'Inspetor') => Promise<{ success: boolean; error?: string }>;
  logout: (router: any) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loading: true,
  isInitialized: false,
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
  
  checkUserSession: async (router, pathname) => {
    const isPublicPage = pathname === '/login' || pathname === '/register' || pathname === '/';
    
    // Avoid re-checking if already initialized
    if (get().isInitialized) {
        // If on a protected page without a user, redirect.
        if (!isPublicPage && !get().user) {
            router.replace('/login');
        }
        set({ loading: false });
        return;
    }
    
    const userId = localStorage.getItem('userId');
    if (userId) {
        try {
            const userDocRef = doc(firestore, 'users', userId);
            const userDoc = await getDoc(userDocRef);
            if (userDoc.exists()) {
                set({ user: userDoc.data() as UserProfile });
            } else {
                localStorage.removeItem('userId');
                if (!isPublicPage) router.replace('/login');
            }
        } catch (error) {
            console.error("Error fetching user session:", error);
            localStorage.removeItem('userId');
            if (!isPublicPage) router.replace('/login');
        }
    } else {
        if (!isPublicPage) router.replace('/login');
    }
    set({ loading: false, isInitialized: true });
  },

  login: async (email, password) => {
    set({ loading: true });
    const usersRef = collection(firestore, "users");
    const q = query(usersRef, where("email", "==", email.trim().toLowerCase()));
    
    try {
        const querySnapshot = await getDocs(q);
        if (querySnapshot.empty) {
            return { success: false, error: 'Usuário não encontrado.' };
        }
        
        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data() as UserProfile;
        
        if (userData.password !== password) {
            return { success: false, error: 'Senha incorreta.' };
        }
        
        set({ user: userData });
        localStorage.setItem('userId', userData.id);
        return { success: true };
    } catch (error) {
        return { success: false, error: 'Ocorreu um erro ao tentar fazer login.' };
    } finally {
        set({ loading: false });
    }
  },

  signUp: async (fullName, email, password, role) => {
    set({ loading: true });
    const cleanEmail = email.trim().toLowerCase();
    const usersRef = collection(firestore, "users");
    const q = query(usersRef, where("email", "==", cleanEmail));
    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
        set({ loading: false });
        return { success: false, error: 'Este e-mail já está em uso.' };
    }
    
    try {
        const ADMIN_EMAILS = ['joaop.rodriguesviana@gmail.com', 'cq01@deepsea-tech.com'];
        const finalRole = ADMIN_EMAILS.includes(cleanEmail) ? 'Admin' : role;

        const docRef = doc(collection(firestore, "users"));
        const newUserProfile: UserProfile = {
            id: docRef.id,
            fullName,
            email: cleanEmail,
            password,
            username: cleanEmail.split('@')[0],
            department: 'Controle de Qualidade',
            role: finalRole,
            lastLogin: Timestamp.now(),
        };
        await setDoc(docRef, newUserProfile);
        
        set({ user: newUserProfile });
        localStorage.setItem('userId', docRef.id);
        return { success: true };
    } catch (error) {
        console.error("Sign up error: ", error);
        return { success: false, error: 'Falha ao registrar.' };
    } finally {
        set({ loading: false });
    }
  },

  logout: (router) => {
    set({ user: null, isInitialized: false }); // Reset initialization status
    localStorage.removeItem('userId');
    // Clear all data stores on logout
    useProjectStore.getState().clear();
    useEquipmentStore.getState().clear();
    usePartStore.getState().clear();
    useJointStore.getState().clear();
    useUserStore.getState().clear();
    router.push('/login');
  },
}));
