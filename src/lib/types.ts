import type { Timestamp } from 'firebase/firestore';

// UserProfile to be stored in Firestore
export interface UserProfile {
  id: string; // UID from Firebase Auth
  username: string;
  fullName: string;
  email: string;
  department: string;
  role: 'Inspetor' | 'Supervisor' | 'Admin';
  lastLogin: Timestamp;
}

// NDT Report (Non-Destructive Testing)
export type NDTStatus = 'Aprovado' | 'Reprovado' | 'Pendente' | '';

export interface NDTReport {
  status: NDTStatus;
  date: Timestamp | null;
}

// Weld Joint
export type JointStatus = 'APROVADO' | 'REJEITADO' | 'PENDENTE' | 'REPARADO' | '';

export interface Joint {
  id: string;
  name: string; // "Junta XXX"
  projectId: string;
  equipmentId: string;
  partId: string;

  // Welding Process
  rootCR: string;
  fillingCR: string;
  finishingCR: string;

  rootStamp: string;
  fillingStamp: string;
  finishingStamp: string;

  rootDate: Timestamp | null;
  fillingDate: Timestamp | null;
  finishingDate: Timestamp | null;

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
  projectId: string;
  equipmentId: string;
}

// Equipment
export interface Equipment {
  id: string;
  name: string;
  projectId: string;
}

// Project
export interface Project {
    id: string;
    name: string;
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

    