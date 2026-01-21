import { create } from 'zustand';
import { Part } from '@/lib/types';

interface PartState {
  partsByEquipment: { [equipmentId: string]: Part[] };
  setParts: (equipmentId: string, parts: Part[]) => void;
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
  clear: () => set({ partsByEquipment: {} }),
  invalidateEquipment: (equipmentId) =>
    set((state) => {
      const newPartsByEquipment = { ...state.partsByEquipment };
      delete newPartsByEquipment[equipmentId];
      return { partsByEquipment: newPartsByEquipment };
    }),
}));
