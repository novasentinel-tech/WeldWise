// UserProfile to be stored in Firestore
export interface UserProfile {
  id: string; // UID from Firebase Auth
  username: string;
  fullName: string;
  email: string;
  department: string;
  role: 'Inspetor' | 'Supervisor' | 'Admin';
  lastLogin: string;
}

// NDT Report (Non-Destructive Testing)
export type NDTStatus = 'Aprovado' | 'Reprovado' | 'Pendente';

export interface NDTReport {
  status: NDTStatus;
  date: string; // format: YYYY-MM-DD
}

// Weld Joint
export type JointStatus = 'APROVADO' | 'REJEITADO' | 'PENDENTE' | 'REPARADO';

export interface Joint {
  id: string;
  name: string; // "Junta XXX"

  // Welding Process
  rootCR: string;
  fillingCR: string;
  finishingCR: string;

  rootStamp: string;
  fillingStamp: string;
  finishingStamp: string;

  rootDate: string;
  fillingDate: string;
  finishingDate: string;

  rootEPS: string;
  fillingEPS: string;
  finishingEPS: string;

  // NDT Reports
  va: NDTReport; // Visual Adjustment
  evs: NDTReport; // Visual Welding Test
  lp: NDTReport; // Liquid Penetrant
  rx: NDTReport; // X-Ray
  us: NDTReport; // Ultrasound

  // General
  status: JointStatus;
  observations: string;
}

// Part
export interface Part {
  id: string;
  name: string;
  joints?: Joint[]; // This will be a subcollection, so it's optional on the Part document
}

// Equipment
export interface Equipment {
  id: string;
  name: string;
  parts?: Part[]; // This will be a subcollection, so it's optional on the Equipment document
}

// This is the old user type, keeping for reference for login mapping
export interface User {
  id: number;
  username: string;
  password?: string;
  fullName: string;
  email: string;
  department: string;
  role: 'Inspetor' | 'Supervisor' | 'Admin';
  lastLogin: string;
}
