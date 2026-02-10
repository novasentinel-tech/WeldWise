'use client';

import * as XLSX from 'xlsx';
import {
  addDoc,
  collection,
  getDocs,
  query,
  where,
  doc,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/init';
import type { Joint, NDTStatus, JointStatus } from '@/lib/types';

const { firestore } = initializeFirebase();

const EXCEL_DATE_OFFSET = 25569; // Days between Excel epoch (1900) and Unix epoch (1970)
const MILLISECONDS_IN_A_DAY = 86400 * 1000;

// Helper to convert Excel's date number to a JS Date object
const excelDateToJSDate = (excelDate: number | string): Date | null => {
  if (typeof excelDate === 'string') {
    // Handles DD-MM-YYYY and DD/MM/YYYY
    const parts = excelDate.split(/[-/]/);
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1; // JS months are 0-indexed
      const year = parseInt(parts[2], 10);
      
      if (!isNaN(day) && !isNaN(month) && !isNaN(year) && String(year).length === 4) {
        const date = new Date(year, month, day);
        if (date.getFullYear() === year && date.getMonth() === month && date.getDate() === day) {
          return date;
        }
      }
    }
    
    // Fallback for ISO dates or other formats
    const parsedDate = new Date(excelDate);
    if (!isNaN(parsedDate.getTime())) {
        return parsedDate;
    }

    return null;
  }
  if (typeof excelDate === 'number' && excelDate > 0) {
    return new Date((excelDate - EXCEL_DATE_OFFSET) * MILLISECONDS_IN_A_DAY);
  }
  return null;
};

const parseDateForFirestore = (date: any): Timestamp | null => {
  if (!date) return null;
  if (date instanceof Date) return Timestamp.fromDate(date);
  if (date instanceof Timestamp) return date;

  const jsDate = excelDateToJSDate(date);
  return jsDate ? Timestamp.fromDate(jsDate) : null;
};

export async function generateExcelTemplate(): Promise<string> {
  const wb = XLSX.utils.book_new();

  const headers = [
    'Nome do Projeto',
    'Nome do Equipamento',
    'Nome da Peça',
    'Nome da Junta',
    'Status Geral', // (APROVADO, REJEITADO, PENDENTE, REPARADO)
    'Observações',
    'CR de Raiz',
    'Sinete de Raiz',
    'EPS de Raiz',
    'Data de Raiz (DD-MM-YYYY)',
    'CR de Enchimento',
    'Sinete de Enchimento',
    'EPS de Enchimento',
    'Data de Enchimento (DD-MM-YYYY)',
    'CR de Acabamento',
    'Sinete de Acabamento',
    'EPS de Acabamento',
    'Data de Acabamento (DD-MM-YYYY)',
    'Status VA', // (Aprovado, Reprovado, Pendente)
    'Data VA (DD-MM-YYYY)',
    'Status EVS',
    'Data EVS (DD-MM-YYYY)',
    'Status LP',
    'Data LP (DD-MM-YYYY)',
    'Status PM',
    'Data PM (DD-MM-YYYY)',
    'Status RX',
    'Data RX (DD-MM-YYYY)',
    'Status US',
    'Data US (DD-MM-YYYY)',
  ];

  const sheet = XLSX.utils.json_to_sheet([], { header: headers });
  
  XLSX.utils.book_append_sheet(wb, sheet, 'Importar Dados');
  
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return buffer.toString('base64');
}


// --- IMPORT LOGIC ---

type ImportCache = {
  projects: Map<string, string>; // name -> id
  equipments: Map<string, string>; // projectId-name -> id
  parts: Map<string, string>; // equipmentId-name -> id
};

const getOrCreateProject = async (name: string, cache: ImportCache): Promise<string> => {
  if (cache.projects.has(name)) return cache.projects.get(name)!;

  const projectsRef = collection(firestore, 'projects');
  const q = query(projectsRef, where('name', '==', name));
  const snapshot = await getDocs(q);

  if (!snapshot.empty) {
    const id = snapshot.docs[0].id;
    cache.projects.set(name, id);
    return id;
  }

  const docRef = await addDoc(projectsRef, { name });
  cache.projects.set(name, docRef.id);
  return docRef.id;
};

const getOrCreateEquipment = async (projectId: string, name: string, cache: ImportCache): Promise<string> => {
  const cacheKey = `${projectId}-${name}`;
  if (cache.equipments.has(cacheKey)) return cache.equipments.get(cacheKey)!;

  const equipmentsRef = collection(firestore, 'projects', projectId, 'equipments');
  const q = query(equipmentsRef, where('name', '==', name));
  const snapshot = await getDocs(q);

  if (!snapshot.empty) {
    const id = snapshot.docs[0].id;
    cache.equipments.set(cacheKey, id);
    return id;
  }

  const docRef = await addDoc(equipmentsRef, { name, projectId });
  cache.equipments.set(cacheKey, docRef.id);
  return docRef.id;
};

const getOrCreatePart = async (projectId: string, equipmentId: string, name: string, cache: ImportCache): Promise<string> => {
  const cacheKey = `${equipmentId}-${name}`;
  if (cache.parts.has(cacheKey)) return cache.parts.get(cacheKey)!;

  const partsRef = collection(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts');
  const q = query(partsRef, where('name', '==', name));
  const snapshot = await getDocs(q);

  if (!snapshot.empty) {
    const id = snapshot.docs[0].id;
    cache.parts.set(cacheKey, id);
    return id;
  }

  const docRef = await addDoc(partsRef, { name, projectId, equipmentId });
  cache.parts.set(cacheKey, docRef.id);
  return docRef.id;
};

const createOrUpdateJoint = async (projectId: string, equipmentId: string, partId: string, jointData: any) => {
  const jointsRef = collection(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts', partId, 'joints');
  const q = query(jointsRef, where('name', '==', jointData.name));
  const snapshot = await getDocs(q);

  const dataToSave: Omit<Joint, 'id'> = {
      name: jointData.name,
      projectId,
      equipmentId,
      partId,
      status: (jointData.status || 'PENDENTE') as JointStatus,
      observations: jointData.observations || '',
      rootCR: jointData.rootCR || '',
      rootStamp: jointData.rootStamp || '',
      rootEPS: jointData.rootEPS || '',
      rootDate: parseDateForFirestore(jointData.rootDate),
      fillingCR: jointData.fillingCR || '',
      fillingStamp: jointData.fillingStamp || '',
      fillingEPS: jointData.fillingEPS || '',
      fillingDate: parseDateForFirestore(jointData.fillingDate),
      finishingCR: jointData.finishingCR || '',
      finishingStamp: jointData.finishingStamp || '',
      finishingEPS: jointData.finishingEPS || '',
      finishingDate: parseDateForFirestore(jointData.finishingDate),
      va: { status: (jointData.vaStatus || 'Pendente') as NDTStatus, date: parseDateForFirestore(jointData.vaDate) },
      evs: { status: (jointData.evsStatus || 'Pendente') as NDTStatus, date: parseDateForFirestore(jointData.evsDate) },
      lp: { status: (jointData.lpStatus || 'Pendente') as NDTStatus, date: parseDateForFirestore(jointData.lpDate) },
      pm: { status: (jointData.pmStatus || 'Pendente') as NDTStatus, date: parseDateForFirestore(jointData.pmDate) },
      rx: { status: (jointData.rxStatus || 'Pendente') as NDTStatus, date: parseDateForFirestore(jointData.rxDate) },
      us: { status: (jointData.usStatus || 'Pendente') as NDTStatus, date: parseDateForFirestore(jointData.usDate) },
  };

  if (!snapshot.empty) {
      // Update existing joint
      const jointId = snapshot.docs[0].id;
      const jointDocRef = doc(firestore, 'projects', projectId, 'equipments', equipmentId, 'parts', partId, 'joints', jointId);
      await setDoc(jointDocRef, dataToSave, { merge: true });
  } else {
      // Create new joint
      await addDoc(jointsRef, dataToSave);
  }
};


export async function importDataFromExcel(base64: string): Promise<{ success: boolean; message: string }> {
  try {
    const wb = XLSX.read(Buffer.from(base64, 'base64'), { type: 'buffer', cellDates: true });
    const sheetName = wb.SheetNames[0];
    if (!sheetName) {
        throw new Error('Nenhuma planilha encontrada no arquivo Excel.');
    }
    const sheet = wb.Sheets[sheetName];
    const data: any[] = XLSX.utils.sheet_to_json(sheet);

    if (data.length === 0) {
        return { success: true, message: 'Planilha vazia, nenhuma ação realizada.' };
    }

    const cache: ImportCache = {
        projects: new Map(),
        equipments: new Map(),
        parts: new Map(),
    };
    
    let processedCount = 0;
    for (const row of data) {
      const projectName = row['Nome do Projeto']?.trim();
      const equipmentName = row['Nome do Equipamento']?.trim();
      const partName = row['Nome da Peça']?.trim();
      const jointName = row['Nome da Junta']?.trim();

      if (!projectName || !equipmentName || !partName || !jointName) {
        // Skip row if essential hierarchy names are missing
        continue;
      }

      const projectId = await getOrCreateProject(projectName, cache);
      const equipmentId = await getOrCreateEquipment(projectId, equipmentName, cache);
      const partId = await getOrCreatePart(projectId, equipmentId, partName, cache);
      
      const jointData = {
          name: jointName,
          status: row['Status Geral'],
          observations: row['Observações'],
          rootCR: row['CR de Raiz'],
          rootStamp: row['Sinete de Raiz'],
          rootEPS: row['EPS de Raiz'],
          rootDate: row['Data de Raiz (DD-MM-YYYY)'],
          fillingCR: row['CR de Enchimento'],
          fillingStamp: row['Sinete de Enchimento'],
          fillingEPS: row['EPS de Enchimento'],
          fillingDate: row['Data de Enchimento (DD-MM-YYYY)'],
          finishingCR: row['CR de Acabamento'],
          finishingStamp: row['Sinete de Acabamento'],
          finishingEPS: row['EPS de Acabamento'],
          finishingDate: row['Data de Acabamento (DD-MM-YYYY)'],
          vaStatus: row['Status VA'],
          vaDate: row['Data VA (DD-MM-YYYY)'],
          evsStatus: row['Status EVS'],
          evsDate: row['Data EVS (DD-MM-YYYY)'],
          lpStatus: row['Status LP'],
          lpDate: row['Data LP (DD-MM-YYYY)'],
          pmStatus: row['Status PM'],
          pmDate: row['Data PM (DD-MM-YYYY)'],
          rxStatus: row['Status RX'],
          rxDate: row['Data RX (DD-MM-YYYY)'],
          usStatus: row['Status US'],
          usDate: row['Data US (DD-MM-YYYY)'],
      };

      await createOrUpdateJoint(projectId, equipmentId, partId, jointData);
      processedCount++;
    }

    return { success: true, message: `${processedCount} juntas foram importadas/atualizadas com sucesso!` };

  } catch (error: any) {
    console.error("Import failed:", error);
    return { success: false, message: error.message || 'Ocorreu um erro desconhecido durante a importação.' };
  }
}
