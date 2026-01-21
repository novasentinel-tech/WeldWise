import { create } from 'zustand';
import { Equipment } from '@/lib/types';

interface EquipmentState {
  equipmentsByProject: { [projectId: string]: Equipment[] };
  setEquipments: (projectId: string, equipments: Equipment[]) => void;
  clear: () => void;
  invalidateProject: (projectId: string) => void;
}

export const useEquipmentStore = create<EquipmentState>((set) => ({
  equipmentsByProject: {},
  setEquipments: (projectId, equipments) =>
    set((state) => ({
      equipmentsByProject: {
        ...state.equipmentsByProject,
        [projectId]: equipments,
      },
    })),
  clear: () => set({ equipmentsByProject: {} }),
  invalidateProject: (projectId) =>
    set((state) => {
      const newEquipmentsByProject = { ...state.equipmentsByProject };
      delete newEquipmentsByProject[projectId];
      return { equipmentsByProject: newEquipmentsByProject };
    }),
}));
