import { create } from 'zustand';
import { Part } from '@/lib/types';

interface PartState {
  partsByEquipment: { [equipmentId: string]: Part[] };
  setParts: (equipmentId: string, parts: Part[]) => void;
  removePart: (equipmentId: string, partId: string) => void;
  clear: () => void;
  invalidateEquipment: (equipmentId: string) => void;
}

export const usePartStore = create<PartState>((set) => ({
  partsByEquipment: {},
  setParts: (equipmentId, parts) =>
    set((state) => ({
      partsByEquipment: {
        ...state.partsByEquipment,
        [equipmentId]: parts,
      },
    })),
  removePart: (equipmentId, partId) =>
    set((state) => {
      const equipmentParts = state.partsByEquipment[equipmentId] || [];
      return {
        partsByEquipment: {
          ...state.partsByEquipment,
          [equipmentId]: equipmentParts.filter(p => p.id !== partId),
        },
      };
    }),
  clear: () => set({ partsByEquipment: {} }),
  invalidateEquipment: (equipmentId) =>
    set((state) => {
      const newPartsByEquipment = { ...state.partsByEquipment };
      delete newPartsByEquipment[equipmentId];
      return { partsByEquipment: newPartsByEquipment };
    }),
}));
