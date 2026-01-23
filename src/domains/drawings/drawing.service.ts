import { collection, getDocs, query, orderBy, doc, getDoc, deleteDoc, setDoc, Timestamp } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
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

export function addDrawing(
  projectId: string,
  file: File,
  name: string,
  onProgress: (progress: number) => void
): Promise<Drawing> {
  const drawingsCollectionRef = collection(
    firestore,
    'projects',
    projectId,
    'drawings'
  );

  const newDocRef = doc(drawingsCollectionRef);
  
  const storageRef = ref(storage, `drawings/${projectId}/${newDocRef.id}/${file.name}`);
  const uploadTask = uploadBytesResumable(storageRef, file);

  return new Promise((resolve, reject) => {
    uploadTask.on('state_changed',
      (snapshot) => {
        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
        onProgress(progress);
      },
      (error) => {
        console.error("Upload failed:", error);
        reject(error);
      },
      async () => {
        try {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

          const newDrawingData: Omit<Drawing, 'id'> = {
            name: name,
            fileName: file.name,
            fileType: file.type,
            fileSize: file.size,
            url: downloadURL,
            projectId: projectId,
            association: null,
            annotations: [],
            uploadedAt: Timestamp.now(),
          };

          await setDoc(newDocRef, newDrawingData);

          resolve({ id: newDocRef.id, ...newDrawingData });
        } catch (error) {
          console.error("Firestore doc creation failed:", error);
          reject(error);
        }
      }
    );
  });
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
