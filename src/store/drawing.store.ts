import { create } from 'zustand';
import { Drawing } from '@/lib/types';

interface DrawingState {
  drawingsByProject: { [projectId: string]: Drawing[] };
  setDrawings: (projectId: string, drawings: Drawing[]) => void;
  addDrawing: (projectId: string, drawing: Drawing) => void;
  updateDrawing: (projectId: string, drawing: Drawing) => void;
  removeDrawing: (projectId: string, drawingId: string) => void;
  clear: () => void;
  invalidateProject: (projectId: string) => void;
}

export const useDrawingStore = create<DrawingState>((set) => ({
  drawingsByProject: {},
  setDrawings: (projectId, drawings) =>
    set((state) => ({
      drawingsByProject: {
        ...state.drawingsByProject,
        [projectId]: drawings,
      },
    })),
  addDrawing: (projectId, drawing) =>
    set((state) => ({
      drawingsByProject: {
        ...state.drawingsByProject,
        [projectId]: [drawing, ...(state.drawingsByProject[projectId] || [])],
      },
    })),
  updateDrawing: (projectId, updatedDrawing) =>
    set((state) => ({
      drawingsByProject: {
        ...state.drawingsByProject,
        [projectId]: (state.drawingsByProject[projectId] || []).map(d =>
          d.id === updatedDrawing.id ? updatedDrawing : d
        ),
      },
    })),
  removeDrawing: (projectId, drawingId) =>
    set((state) => ({
      drawingsByProject: {
        ...state.drawingsByProject,
        [projectId]: (state.drawingsByProject[projectId] || []).filter(d => d.id !== drawingId),
      },
    })),
  clear: () => set({ drawingsByProject: {} }),
  invalidateProject: (projectId) =>
    set((state) => {
      const newDrawingsByProject = { ...state.drawingsByProject };
      delete newDrawingsByProject[projectId];
      return { drawingsByProject: newDrawingsByProject };
    }),
}));
