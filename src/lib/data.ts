import type { User, Equipment } from './types';

export const users: User[] = [
  {
    id: 1,
    username: 'JAMES',
    password: 'James12345',
    fullName: 'James R. A. Souza',
    email: 'james.rasouza@company.com',
    department: 'Controle de Qualidade',
    role: 'Inspetor',
    lastLogin: '2025-01-20T10:00:00Z',
  },
  {
    id: 2,
    username: 'JEOVAN',
    password: 'Jeovan12345',
    fullName: 'Jeovan Godoy',
    email: 'jeovan.g@company.com',
    department: 'Controle de Qualidade',
    role: 'Inspetor',
    lastLogin: '2025-01-19T14:30:00Z',
  },
  {
    id: 3,
    username: 'LUCIO',
    password: 'Lucio12345',
    fullName: 'Lucio R. Mendes',
    email: 'lucior@company.com',
    department: 'Controle de Qualidade',
    role: 'Supervisor',
    lastLogin: '2025-01-18T09:00:00Z',
  },
];

// Mock data is no longer used for equipments, parts, and joints.
// It will be fetched from Firestore.
// You can populate your Firestore 'equipments' collection with similar data to get started.
export const equipments: Equipment[] = [];
