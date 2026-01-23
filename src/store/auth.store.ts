import { create } from 'zustand';
import { UserProfile } from '@/lib/types';
import { doc, getDoc, setDoc, Timestamp, collection, getDocs, query, where } from 'firebase/firestore';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  sendPasswordResetEmail,
  type User as FirebaseUser
} from 'firebase/auth';
import { initializeFirebase } from '@/firebase/init';
import { useProjectStore } from './project.store';
import { useEquipmentStore } from './equipment.store';
import { usePartStore } from './part.store';
import { useJointStore } from './joint.store';
import { useUserStore } from './user.store';

const { firestore, auth } = initializeFirebase();

interface AuthState {
  user: UserProfile | null;
  firebaseUser: FirebaseUser | null;
  loading: boolean;
  isInitialized: boolean;
  error: string | null;
  setError: (error: string | null) => void;
  initializeAuth: (router: any) => () => void;
  login: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, password: string, role: 'Admin' | 'Inspetor') => Promise<{ success: boolean; error?: string }>;
  logout: (router: any) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ success: boolean; error?: string }>;
}

const fetchUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const userDocRef = doc(firestore, 'users', uid);
  const userDoc = await getDoc(userDocRef);
  if (userDoc.exists()) {
    return userDoc.data() as UserProfile;
  }
  return null;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  firebaseUser: null,
  loading: true,
  isInitialized: false,
  error: null,

  setError: (error) => set({ error }),

  initializeAuth: (router) => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      // Only set loading on initial app load, not on every auth change
      if (!get().isInitialized) {
        set({ loading: true });
      }

      if (firebaseUser) {
        const userProfile = await fetchUserProfile(firebaseUser.uid);
        
        if (userProfile) {
            // Special check to upgrade to Admin if email matches
            const ADMIN_EMAILS = ['joaop.rodriguesviana@gmail.com', 'cq01@deepsea-tech.com'];
            if (firebaseUser.email && ADMIN_EMAILS.includes(firebaseUser.email.trim().toLowerCase()) && userProfile.role !== 'Admin') {
                userProfile.role = 'Admin';
                await setDoc(doc(firestore, 'users', userProfile.id), { role: 'Admin' }, { merge: true });
            }

            set({ user: userProfile, firebaseUser, isInitialized: true, loading: false, error: null });

            const isPublicPage = router.pathname === '/login' || router.pathname === '/register' || router.pathname === '/' || router.pathname === '/forgot-password';
            if (isPublicPage) {
                router.replace('/dashboard');
            }
        } else {
            // User authenticated but no profile found. This is an error state.
            await signOut(auth); // This will re-trigger onAuthStateChanged with user=null
        }
      } else {
        // User is not logged in
        set({ user: null, firebaseUser: null, isInitialized: true, loading: false });
        const isPublicPage = router.pathname === '/login' || router.pathname === '/register' || router.pathname === '/' || router.pathname === '/forgot-password';
        if (!isPublicPage) {
            router.replace('/login');
        }
      }
    });
    return unsubscribe;
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const userProfile = await fetchUserProfile(userCredential.user.uid);

      if (!userProfile) {
        await signOut(auth); // Sign out the user if their profile doesn't exist
        throw new Error('Perfil de usuário não encontrado no banco de dados.');
      }

      // Check for admin role update
      const ADMIN_EMAILS = ['joaop.rodriguesviana@gmail.com', 'cq01@deepsea-tech.com'];
      if (userCredential.user.email && ADMIN_EMAILS.includes(userCredential.user.email.trim().toLowerCase()) && userProfile.role !== 'Admin') {
        userProfile.role = 'Admin';
        await setDoc(doc(firestore, 'users', userCredential.user.uid), { role: 'Admin' }, { merge: true });
      }
      
      // Directly set the user state upon successful login and profile fetch.
      set({ user: userProfile, firebaseUser: userCredential.user, loading: false, isInitialized: true });
    } catch (error: any) {
      let message = 'Ocorreu um erro ao tentar fazer login.';
      if (error.code === 'auth/invalid-credential') {
          message = 'Credenciais inválidas. Verifique o e-mail e a senha.';
      } else if (error.message) {
          message = error.message;
      }
      set({ loading: false, error: message });
      throw error; // Re-throw error to be caught by the calling component
    }
  },

  signUp: async (fullName, email, password, role) => {
    set({ loading: true });
    try {
        const usersRef = collection(firestore, "users");
        const q = query(usersRef, where("email", "==", email.trim().toLowerCase()));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            set({ loading: false });
            return { success: false, error: 'Este e-mail já está em uso.' };
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const { user: firebaseUser } = userCredential;

        const ADMIN_EMAILS = ['joaop.rodriguesviana@gmail.com', 'cq01@deepsea-tech.com'];
        const finalRole = ADMIN_EMAILS.includes(email.trim().toLowerCase()) ? 'Admin' : role;
        
        const newUserProfile: UserProfile = {
            id: firebaseUser.uid,
            fullName,
            email: firebaseUser.email!,
            username: firebaseUser.email!.split('@')[0],
            department: 'Controle de Qualidade',
            role: finalRole,
            lastLogin: Timestamp.now(),
        };
        
        await setDoc(doc(firestore, 'users', firebaseUser.uid), newUserProfile);
        
        // Let onAuthStateChanged handle setting the user
        return { success: true };
    } catch (error: any) {
        let message = 'Falha ao registrar.';
        if (error.code === 'auth/email-already-in-use') {
            message = 'Este e-mail já está em uso.';
        }
        set({ loading: false });
        return { success: false, error: message };
    }
  },

  sendPasswordReset: async (email) => {
    set({ loading: true });
    try {
      await sendPasswordResetEmail(auth, email);
      set({ loading: false });
      return { success: true };
    } catch (error: any) {
      let message = 'Ocorreu um erro ao tentar redefinir a senha.';
      if (error.code === 'auth/user-not-found') {
        message = 'Nenhum usuário encontrado com este e-mail.';
      }
      set({ loading: false });
      return { success: false, error: message };
    }
  },

  logout: async (router) => {
    await signOut(auth);
    // Clear all data stores on logout
    useProjectStore.getState().clear();
    useEquipmentStore.getState().clear();
    usePartStore.getState().clear();
    useJointStore.getState().clear();
    useUserStore.getState().clear();
    set({ user: null, firebaseUser: null, isInitialized: false, loading: false });
    router.push('/login');
  },
}));
