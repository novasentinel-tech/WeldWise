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
  initializeAuth: (router: any) => () => void;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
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

  initializeAuth: (router) => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      set({ loading: true });
      if (firebaseUser) {
        set({ firebaseUser });
        const userProfile = await fetchUserProfile(firebaseUser.uid);
        set({ user: userProfile });
        
        const isPublicPage = router.pathname === '/login' || router.pathname === '/register' || router.pathname === '/' || router.pathname === '/forgot-password';
        if (isPublicPage && userProfile) {
            router.replace('/dashboard');
        }
      } else {
        set({ user: null, firebaseUser: null });
        const isPublicPage = router.pathname === '/login' || router.pathname === '/register' || router.pathname === '/' || router.pathname === '/forgot-password';
        if (!isPublicPage) {
            router.replace('/login');
        }
      }
      set({ loading: false, isInitialized: true });
    });
    return unsubscribe;
  },

  login: async (email, password) => {
    set({ loading: true });
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        // Auth state change is handled by onAuthStateChanged, which will fetch the profile.
        // We can check for the admin role update here as a special case.
        const userProfile = await fetchUserProfile(userCredential.user.uid);
        const ADMIN_EMAILS = ['joaop.rodriguesviana@gmail.com', 'cq01@deepsea-tech.com'];
        const isAdminEmail = ADMIN_EMAILS.includes(email.trim().toLowerCase());
        
        if (userProfile && isAdminEmail && userProfile.role !== 'Admin') {
            userProfile.role = 'Admin';
            await setDoc(doc(firestore, 'users', userProfile.id), { role: 'Admin' }, { merge: true });
            set({user: userProfile}); // update store immediately
        }

        return { success: true };
    } catch (error: any) {
        console.error("Login error:", error);
        let message = 'Ocorreu um erro ao tentar fazer login.';
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
            message = 'Credenciais inválidas. Verifique o e-mail e a senha.';
        }
        set({ loading: false });
        return { success: false, error: message };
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
        console.error("Sign up error: ", error);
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
      console.error("Password reset error:", error);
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
