import { collection, getDocs, query, orderBy, doc, deleteDoc, setDoc, addDoc, Timestamp } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/init';
import type { Drawing } from '@/lib/types';

const { firestore } = initializeFirebase();

export async function fetchDrawings(projectId: string): Promise<Drawing[]> {
    const drawingsCollectionRef = collection(firestore, 'projects', projectId, 'drawings');
    const drawingsQuery = query(drawingsCollectionRef, orderBy('uploadedAt', 'desc'));
    const querySnapshot = await getDocs(drawingsQuery);
    const fetchedDrawings: Drawing[] = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
    } as Drawing));
    return fetchedDrawings;
}

export async function addDrawing(
  projectId: string,
  fileDataUrl: string,
  fileName: string,
  name: string
): Promise<Drawing> {
  const drawingsCollectionRef = collection(
    firestore,
    'projects',
    projectId,
    'drawings'
  );

  const newDrawingData: Omit<Drawing, 'id'> = {
    name: name,
    fileName: fileName,
    url: fileDataUrl, // Store the Data URL directly
    projectId: projectId,
    association: null,
    annotations: [],
    uploadedAt: Timestamp.now(),
  };

  const docRef = await addDoc(drawingsCollectionRef, newDrawingData);

  return { id: docRef.id, ...newDrawingData };
}

export async function updateDrawing(
  projectId: string,
  drawingId: string,
  data: Partial<Omit<Drawing, 'id'>>
): Promise<void> {
  const drawingDocRef = doc(firestore, 'projects', projectId, 'drawings', drawingId);
  await setDoc(drawingDocRef, data, { merge: true });
}

export async function deleteDrawing(projectId: string, drawingId: string): Promise<void> {
    // In a real app, this would also delete the file from Storage.
    const drawingDocRef = doc(firestore, 'projects', projectId, 'drawings', drawingId);
    await deleteDoc(drawingDocRef);
}
