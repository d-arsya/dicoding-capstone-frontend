import { create } from 'zustand'
import { initialMenu } from './recipes-fixtures'
import type { MenuItem, RecipeLine, RecipeVariant } from './recipes-fixtures'

interface RecipesState {
  menu: readonly MenuItem[]
  saveRecipe: (
    id: string,
    lines: RecipeLine[],
    variants: RecipeVariant[],
  ) => void
}

/** Prototype stand-in for the recipes API (becomes Query + MSW). */
export const useRecipesStore = create<RecipesState>()((set) => ({
  menu: initialMenu,
  saveRecipe: (id, lines, variants) =>
    set((state) => ({
      menu: state.menu.map((item) =>
        item.id === id ? { ...item, lines, variants } : item,
      ),
    })),
}))
