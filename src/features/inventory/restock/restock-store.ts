import { create } from 'zustand'

export interface SuggestedItem {
  ingredientId: string
  /** Suggested amount to buy, in the stock unit. */
  suggested: number
}

interface RestockState {
  /** What was ticked on the suggestions page; `null` before any selection. */
  selection: readonly SuggestedItem[] | null
  setSelection: (items: readonly SuggestedItem[]) => void
}

/** Carries the ticked suggestions from the restock page into the drafts page. */
export const useRestockStore = create<RestockState>()((set) => ({
  selection: null,
  setSelection: (items) => set({ selection: items }),
}))
