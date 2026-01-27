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
            
            const updatedJoint: Joint = JSON.parse(JSON.stringify(originalJoint));
            
            const weldingComplete =
                !!(updatedJoint.rootCR && updatedJoint.rootStamp && updatedJoint.rootEPS && updatedJoint.rootDate &&
                updatedJoint.fillingCR && updatedJoint.fillingStamp && updatedJoint.fillingEPS && updatedJoint.fillingDate &&
                updatedJoint.finishingCR && updatedJoint.finishingStamp && updatedJoint.finishingEPS && updatedJoint.finishingDate);
            
            const hasRxOrUs = !!(updatedJoint.rx?.date || updatedJoint.us?.date);

            let newOverallStatus: JointStatus = updatedJoint.status;

            if (weldingComplete) {
                if (hasRxOrUs) {
                    newOverallStatus = 'APROVADO';
                } else {
                    newOverallStatus = 'EM ANDAMENTO';
                }
            } else {
                if (updatedJoint.status !== 'REJEITADO' && updatedJoint.status !== 'REPARADO') {
                     newOverallStatus = 'PENDENTE';
                }
            }
            updatedJoint.status = newOverallStatus;
    
            if (updatedJoint.status === 'APROVADO') {
                 if (!updatedJoint.va.date) updatedJoint.va.status = 'N/A';
                 if (!updatedJoint.evs.date) updatedJoint.evs.status = 'N/A';
                 if (!updatedJoint.lp.date) updatedJoint.lp.status = 'N/A';
                 
                 if(updatedJoint.rx.date && !updatedJoint.us.date) updatedJoint.us.status = 'N/A';
                 if(updatedJoint.us.date && !updatedJoint.rx.date) updatedJoint.rx.status = 'N/A';
            }
            
            const ndts: (keyof Pick<Joint, 'va' | 'evs' | 'lp' | 'rx' | 'us'>)[] = ['va', 'evs', 'lp', 'rx', 'us'];
            for (const ndtKey of ndts) {
                const ndtReport = updatedJoint[ndtKey];
                if (ndtReport.date && (ndtReport.status === 'Pendente' || ndtReport.status === '')) {
                     ndtReport.status = 'Aprovado';
                }
            }

            // Using JSON stringify for a deep-enough comparison for this use case
            if (JSON.stringify(originalJoint) !== JSON.stringify(updatedJoint)) {
                 const { id, ...dataToWrite } = updatedJoint;
                 batch.set(jointDoc.ref, dataToWrite);
                 updatedCount++;
            }
        }
    }

    await batch.commit();
    return { updatedCount };
}
