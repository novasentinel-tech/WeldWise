import { create } from 'zustand';
import { UserProfile } from '@/lib/types';

interface UserState {
  users: UserProfile[];
  isLoaded: boolean;
  setUsers: (users: UserProfile[]) => void;
  removeUser: (userId: string) => void;
  invalidate: () => void;
  clear: () => void;
}

export const useUserStore = create<UserState>((set) => ({
  users: [],
  isLoaded: false,
  setUsers: (users) => set({ users, isLoaded: true }),
  removeUser: (userId) => set((state) => ({
    users: state.users.filter((user) => user.id !== userId),
  })),
  invalidate: () => set({ isLoaded: false }),
  clear: () => set({ users: [], isLoaded: false }),
}));
