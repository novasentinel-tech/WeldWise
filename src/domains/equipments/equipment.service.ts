import { collection, getDocs, doc, deleteDoc } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/init';
import type { Equipment } from '@/lib/types';

const { firestore } = initializeFirebase();

export async function fetchEquipments(projectId: string): Promise<Equipment[]> {
    const equipmentsQuery = collection(firestore, 'projects', projectId, 'equipments');
    const querySnapshot = await getDocs(equipmentsQuery);
    const fetchedEquipments: Equipment[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as Equipment));
    return fetchedEquipments;
}

export async function deleteEquipment(projectId: string, equipmentId: string): Promise<void> {
    const equipmentDocRef = doc(firestore, 'projects', projectId, 'equipments', equipmentId);
    await deleteDoc(equipmentDocRef);
}
