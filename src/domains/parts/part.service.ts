import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';
import type { Part } from '@/lib/types';

const { firestore } = initializeFirebase();

export async function fetchParts(projectId: string, equipmentId: string): Promise<Part[]> {
    const partsCollectionRef = collection(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts');
    const partsQuery = query(partsCollectionRef, orderBy('name'));
    const querySnapshot = await getDocs(partsQuery);
    const fetchedParts: Part[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as Part));
    return fetchedParts;
}
