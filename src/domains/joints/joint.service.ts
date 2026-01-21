import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/init';
import type { Joint } from '@/lib/types';

const { firestore } = initializeFirebase();

export async function fetchJoints(projectId: string, equipmentId: string, partId: string): Promise<Joint[]> {
    const jointsCollectionRef = collection(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts', partId, 'joints');
    const jointsQuery = query(jointsCollectionRef, orderBy('name'));
    const querySnapshot = await getDocs(jointsQuery);
    const fetchedJoints: Joint[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as Joint));
    return fetchedJoints;
}
