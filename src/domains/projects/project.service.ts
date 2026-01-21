import { collection, getDocs } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase';
import type { Project } from '@/lib/types';

const { firestore } = initializeFirebase();

export async function fetchProjects(): Promise<Project[]> {
    const projectsQuery = collection(firestore, 'projects');
    const querySnapshot = await getDocs(projectsQuery);
    const fetchedProjects: Project[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as Project));
    return fetchedProjects;
}
