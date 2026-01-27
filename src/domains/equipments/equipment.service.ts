'use client';
import { collection, getDocs, doc, deleteDoc, writeBatch } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/init';
import type { Equipment, Joint, JointStatus } from '@/lib/types';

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


export async function bulkUpdateJointsStatus(projectId: string, equipmentId: string): Promise<{updatedCount: number}> {
    const partsSnapshot = await getDocs(collection(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts'));
    const batch = writeBatch(firestore);
    let updatedCount = 0;

    const jointPromises = partsSnapshot.docs.map(partDoc => 
        getDocs(collection(partDoc.ref, 'joints'))
    );
    const jointSnapshotsByPart = await Promise.all(jointPromises);

    for (const jointsSnapshot of jointSnapshotsByPart) {
        for (const jointDoc of jointsSnapshot.docs) {
            const originalJoint = { id: jointDoc.id, ...jointDoc.data() } as Joint;
            
            // Create a deep-enough copy to modify without affecting the original object
            const updatedJoint: Joint = {
                ...originalJoint,
                va: { ...originalJoint.va },
                evs: { ...originalJoint.evs },
                lp: { ...originalJoint.lp },
                rx: { ...originalJoint.rx },
                us: { ...originalJoint.us },
            };

            // Rule: If a status was manually set to REJEITADO or REPARADO, we respect that choice and skip auto-evaluation for this joint.
            if (originalJoint.status === 'REJEITADO' || originalJoint.status === 'REPARADO') {
                continue;
            }

            const weldingComplete =
                !!(originalJoint.rootCR && originalJoint.rootStamp && originalJoint.rootEPS && originalJoint.rootDate &&
                originalJoint.fillingCR && originalJoint.fillingStamp && originalJoint.fillingEPS && originalJoint.fillingDate &&
                originalJoint.finishingCR && originalJoint.finishingStamp && originalJoint.finishingEPS && originalJoint.finishingDate);
            
            // Logic for Overall Status
            if (!weldingComplete) {
                // Rule: If welding is not complete, status is PENDENTE.
                updatedJoint.status = 'PENDENTE';
            } else {
                const hasRxOrUs = !!(originalJoint.rx?.date || originalJoint.us?.date);
                if (hasRxOrUs) {
                    // Rule: Welding complete AND critical NDT is present -> APROVADO
                    updatedJoint.status = 'APROVADO';

                    // If approved, any non-critical NDTs without a date are not applicable.
                    if (!originalJoint.va?.date) updatedJoint.va.status = 'N/A';
                    if (!originalJoint.evs?.date) updatedJoint.evs.status = 'N/A';
                    if (!originalJoint.lp?.date) updatedJoint.lp.status = 'N/A';
                    
                    // If one critical NDT is present, the other can be considered N/A if not present.
                    if (originalJoint.rx?.date && !originalJoint.us?.date) updatedJoint.us.status = 'N/A';
                    if (originalJoint.us?.date && !originalJoint.rx?.date) updatedJoint.rx.status = 'N/A';
                } else {
                    // Rule: Welding complete but NO critical NDTs -> EM ANDAMENTO
                    updatedJoint.status = 'EM ANDAMENTO';
                }
            }

            // Logic for Individual NDT Statuses
            const ndts: (keyof Pick<Joint, 'va' | 'evs' | 'lp' | 'rx' | 'us'>)[] = ['va', 'evs', 'lp', 'rx', 'us'];
            for (const ndtKey of ndts) {
                const originalNdt = originalJoint[ndtKey];
                const updatedNdt = updatedJoint[ndtKey];

                if (originalNdt.date && (originalNdt.status === 'Pendente' || originalNdt.status === '')) {
                     updatedNdt.status = 'Aprovado';
                }
            }

            // Compare the original object with the modified one to see if a write is necessary.
            if (JSON.stringify(originalJoint) !== JSON.stringify(updatedJoint)) {
                 const { id, ...dataToWrite } = updatedJoint;
                 batch.set(jointDoc.ref, dataToWrite);
                 updatedCount++;
            }
        }
    }

    if (updatedCount > 0) {
        await batch.commit();
    }
    return { updatedCount };
}