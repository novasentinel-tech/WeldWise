import { collection, getDocs, query, orderBy, doc, getDoc, deleteDoc, setDoc, addDoc, Timestamp } from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { initializeFirebase } from '@/firebase/init';
import type { Drawing } from '@/lib/types';

const { firestore, storage } = initializeFirebase();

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
  file: File,
  name: string
): Promise<Drawing> {
  const drawingsCollectionRef = collection(
    firestore,
    'projects',
    projectId,
    'drawings'
  );

  const newDocRef = doc(drawingsCollectionRef);
  
  const storageRef = ref(storage, `drawings/${projectId}/${newDocRef.id}/${file.name}`);
  const uploadResult = await uploadBytes(storageRef, file);
  const downloadURL = await getDownloadURL(uploadResult.ref);

  const newDrawingData: Omit<Drawing, 'id'> = {
    name: name,
    fileName: file.name,
    url: downloadURL,
    projectId: projectId,
    association: null,
    annotations: [],
    uploadedAt: Timestamp.now(),
  };

  await setDoc(newDocRef, newDrawingData);

  return { id: newDocRef.id, ...newDrawingData };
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
    const drawingDocRef = doc(firestore, 'projects', projectId, 'drawings', drawingId);
    const drawingDoc = await getDoc(drawingDocRef);

    if (drawingDoc.exists()) {
        const drawingData = drawingDoc.data() as Drawing;
        const fileName = drawingData.fileName;
        
        // Delete the file from Storage
        const storageRef = ref(storage, `drawings/${projectId}/${drawingId}/${fileName}`);
        await deleteObject(storageRef).catch((error) => {
            console.warn("Could not delete file from storage:", error);
        });
    }

    await deleteDoc(drawingDocRef);
}
