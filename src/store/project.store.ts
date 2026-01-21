import { create } from 'zustand'
import { Project } from '@/lib/types'

interface ProjectState {
  projects: Project[]
  isLoaded: boolean
  setProjects: (projects: Project[]) => void
  removeProject: (projectId: string) => void;
  invalidate: () => void;
  clear: () => void
}

export const useProjectStore = create<ProjectState>((set) => ({
  projects: [],
  isLoaded: false,
  setProjects: (projects) =>
    set({ projects, isLoaded: true }),
  removeProject: (projectId) => set((state) => ({
    projects: state.projects.filter((p) => p.id !== projectId),
  })),
  invalidate: () => set({ isLoaded: false }),
  clear: () =>
    set({ projects: [], isLoaded: false }),
}))
