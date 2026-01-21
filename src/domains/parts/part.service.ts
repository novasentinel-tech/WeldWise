import { collection, getDocs, query, orderBy, doc, deleteDoc } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/init';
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

export async function deletePart(projectId: string, equipmentId: string, partId: string): Promise<void> {
    const partDocRef = doc(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts', partId);
    await deleteDoc(partDocRef);
}
