import { create } from 'zustand';
import { Joint } from '@/lib/types';

interface JointState {
  jointsByPart: { [partId: string]: Joint[] };
  setJoints: (partId: string, joints: Joint[]) => void;
  addJoint: (partId: string, joint: Joint) => void;
  removeJoint: (partId: string, jointId: string) => void;
  clear: () => void;
  invalidatePart: (partId: string) => void;
}

export const useJointStore = create<JointState>((set) => ({
  jointsByPart: {},
  setJoints: (partId, joints) =>
    set((state) => ({
      jointsByPart: {
        ...state.jointsByPart,
        [partId]: joints,
      },
    })),
  addJoint: (partId, joint) =>
    set((state) => {
      const currentJoints = state.jointsByPart[partId] || [];
      const newJoints = [...currentJoints, joint].sort((a, b) =>
        a.name.localeCompare(b.name)
      );
      return {
        jointsByPart: {
          ...state.jointsByPart,
          [partId]: newJoints,
        },
      };
    }),
  removeJoint: (partId, jointId) =>
    set((state) => {
      const partJoints = state.jointsByPart[partId] || [];
      return {
        jointsByPart: {
          ...state.jointsByPart,
          [partId]: partJoints.filter(j => j.id !== jointId),
        },
      };
    }),
  clear: () => set({ jointsByPart: {} }),
  invalidatePart: (partId) =>
    set((state) => {
      const newJointsByPart = { ...state.jointsByPart };
      delete newJointsByPart[partId];
      return { jointsByPart: newJointsByPart };
    }),
}));
