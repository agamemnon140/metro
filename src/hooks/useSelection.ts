import { create } from 'zustand'

export type Selection =
  | { kind: 'station'; id: string }
  | { kind: 'line'; id: string }
  | { kind: 'works' }
  | null

interface SelectionState {
  selection: Selection
  selectStation: (id: string) => void
  selectLine: (id: string) => void
  selectWorks: () => void
  clear: () => void
}

export const useSelection = create<SelectionState>((set) => ({
  selection: null,
  selectStation: (id) => set({ selection: { kind: 'station', id } }),
  selectLine: (id) => set({ selection: { kind: 'line', id } }),
  selectWorks: () => set({ selection: { kind: 'works' } }),
  clear: () => set({ selection: null }),
}))
