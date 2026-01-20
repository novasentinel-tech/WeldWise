// User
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
  joints: Joint[];
}

// Equipment
export interface Equipment {
  id: string;
  name: string;
  parts: Part[];
}

// Auth Response
export interface AuthResponse {
  success: boolean;
  user?: User;
  message: string;
}
