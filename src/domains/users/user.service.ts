import { collection, getDocs, doc, deleteDoc, setDoc } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/init';
import type { UserProfile } from '@/lib/types';

const { firestore } = initializeFirebase();

export async function fetchUsers(): Promise<UserProfile[]> {
    const usersCollectionRef = collection(firestore, 'users');
    const querySnapshot = await getDocs(usersCollectionRef);
    const fetchedUsers: UserProfile[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as UserProfile));
    return fetchedUsers;
}

export async function deleteUser(userId: string): Promise<void> {
    const userDocRef = doc(firestore, 'users', userId);
    await deleteDoc(userDocRef);
}

export async function updateUserRole(userId: string, role: 'Admin' | 'Inspetor'): Promise<void> {
    const userDocRef = doc(firestore, 'users', userId);
    await setDoc(userDocRef, { role }, { merge: true });
}
