'use server';

import * as XLSX from 'xlsx';
import { fetchProjects } from '@/domains/projects/project.service';
import { fetchEquipments } from '@/domains/equipments/equipment.service';
import { fetchParts } from '@/domains/parts/part.service';
import { fetchJoints } from '@/domains/joints/joint.service';
import { Joint } from '@/lib/types';
import { Timestamp } from 'firebase/firestore';

// Helper to handle Timestamps and flatten nested objects for Excel
const sanitizeData = (data: any[]) => {
  if (data.length === 0) return [];

  // Check if it's joint data by looking for a unique joint property
  const isJointData = 'rootCR' in data[0];

  return data.map(row => {
    const newRow: { [key: string]: any } = {};
    for (const key in row) {
        const value = row[key];
        if (value instanceof Timestamp) {
            newRow[key] = value.toDate().toISOString();
        } else if (isJointData && typeof value === 'object' && value !== null && ('status' in value)) {
            // Flatten NDT report objects (e.g., va, evs)
            newRow[`${key}Status`] = value.status || '';
            newRow[`${key}Date`] = value.date instanceof Timestamp ? value.date.toDate().toISOString() : '';
        } else if (typeof value !== 'object' || value === null) {
            newRow[key] = value;
        }
    }
    return newRow;
  });
};


export async function exportDataToExcel(): Promise<string> {
  const projects = await fetchProjects();
  const allEquipments = (await Promise.all(projects.map(p => fetchEquipments(p.id)))).flat();
  const allParts = (await Promise.all(allEquipments.map(e => fetchParts(e.projectId, e.id)))).flat();
  const allJoints = (await Promise.all(allParts.map(p => fetchJoints(p.projectId, p.equipmentId, p.id)))).flat();

  const wb = XLSX.utils.book_new();
  
  if (projects.length > 0) {
    const projectsSheet = XLSX.utils.json_to_sheet(sanitizeData(projects));
    XLSX.utils.book_append_sheet(wb, projectsSheet, 'Projetos');
  }

  if (allEquipments.length > 0) {
    const equipmentsSheet = XLSX.utils.json_to_sheet(sanitizeData(allEquipments));
    XLSX.utils.book_append_sheet(wb, equipmentsSheet, 'Equipamentos');
  }

  if (allParts.length > 0) {
    const partsSheet = XLSX.utils.json_to_sheet(sanitizeData(allParts));
    XLSX.utils.book_append_sheet(wb, partsSheet, 'Peças');
  }

  if (allJoints.length > 0) {
    const jointsSheet = XLSX.utils.json_to_sheet(sanitizeData(allJoints));
    XLSX.utils.book_append_sheet(wb, jointsSheet, 'Juntas');
  }

  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return buffer.toString('base64');
}

export async function generateExcelTemplate(): Promise<string> {
  const wb = XLSX.utils.book_new();

  const projectHeaders = [{ id: 'id_do_projeto (deixar em branco para criar)', name: 'Nome do Projeto' }];
  const equipmentHeaders = [{ id: 'id_do_equipamento (deixar em branco para criar)', projectId: 'ID do Projeto (obrigatório)', name: 'Nome do Equipamento' }];
  const partHeaders = [{ id: 'id_da_peca (deixar em branco para criar)', projectId: 'ID do Projeto (obrigatório)', equipmentId: 'ID do Equipamento (obrigatório)', name: 'Nome da Peça' }];
  const jointHeaders = [
    {
      id: 'id_da_junta (deixar em branco para criar)',
      name: 'Nome da Junta',
      projectId: 'ID do Projeto (obrigatório)',
      equipmentId: 'ID do Equipamento (obrigatório)',
      partId: 'ID da Peça (obrigatório)',
      status: 'Status Geral (APROVADO, REJEITADO, PENDENTE, REPARADO)',
      observations: 'Observações',
      rootCR: 'CR de Raiz',
      rootStamp: 'Sinete de Raiz',
      rootEPS: 'EPS de Raiz',
      rootDate: 'Data de Raiz (formato ISO: YYYY-MM-DDTHH:mm:ss.sssZ)',
      fillingCR: 'CR de Enchimento',
      fillingStamp: 'Sinete de Enchimento',
      fillingEPS: 'EPS de Enchimento',
      fillingDate: 'Data de Enchimento (formato ISO)',
      finishingCR: 'CR de Acabamento',
      finishingStamp: 'Sinete de Acabamento',
      finishingEPS: 'EPS de Acabamento',
      finishingDate: 'Data de Acabamento (formato ISO)',
      vaStatus: 'Status Visual de Ajuste (Aprovado, Reprovado, Pendente)',
      vaDate: 'Data Visual de Ajuste (formato ISO)',
      evsStatus: 'Status Ensaio Visual de Solda',
      evsDate: 'Data Ensaio Visual de Solda (formato ISO)',
      lpStatus: 'Status Líquidos Penetrantes',
      lpDate: 'Data Líquidos Penetrantes (formato ISO)',
      rxStatus: 'Status Raio-X',
      rxDate: 'Data Raio-X (formato ISO)',
      usStatus: 'Status Ultrassom',
      usDate: 'Data Ultrassom (formato ISO)',
    },
  ];

  const projectsSheet = XLSX.utils.json_to_sheet(projectHeaders);
  XLSX.utils.book_append_sheet(wb, projectsSheet, 'Projetos');
  
  const equipmentsSheet = XLSX.utils.json_to_sheet(equipmentHeaders);
  XLSX.utils.book_append_sheet(wb, equipmentsSheet, 'Equipamentos');

  const partsSheet = XLSX.utils.json_to_sheet(partHeaders);
  XLSX.utils.book_append_sheet(wb, partsSheet, 'Peças');

  const jointsSheet = XLSX.utils.json_to_sheet(jointHeaders);
  XLSX.utils.book_append_sheet(wb, jointsSheet, 'Juntas');
  
  const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  return buffer.toString('base64');
}
