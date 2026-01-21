import { create } from 'zustand'
import { Project } from '@/lib/types'

interface ProjectState {
  projects: Project[]
  isLoaded: boolean
  setProjects: (projects: Project[]) => void
  clear: () => void
}

export const useProjectStore = create<ProjectState>((set) => ({
  projects: [],
  isLoaded: false,

  setProjects: (projects) =>
    set({ projects, isLoaded: true }),

  clear: () =>
    set({ projects: [], isLoaded: false }),
}))
