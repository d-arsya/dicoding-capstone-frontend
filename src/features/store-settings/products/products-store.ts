import { create } from 'zustand'
import {
  initialChatbotUpdatedAt,
  initialProducts,
  productsNow,
} from './products-fixtures'
import type { Product } from './products-fixtures'

const CHATBOT_SYNC_MS = 2500

interface ProductsState {
  products: readonly Product[]
  chatbot: { syncing: boolean; updatedAt: string }
  /** The product just created without a recipe; drives the list banner. */
  recipeReminder: string | null
  /** Marks the most recently created product with a NEW tag. */
  lastAddedId: string | null
  /** One-shot message the list shows as a toast after a save. */
  notice: { title: string; description: string } | null
  addProduct: (draft: Omit<Product, 'id'>) => Product
  updateProduct: (id: string, draft: Omit<Product, 'id'>) => void
  setOnMenu: (id: string, onMenu: boolean) => void
  dismissRecipeReminder: () => void
  clearNotice: () => void
}

function slug(name: string, taken: readonly Product[]): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  let candidate = base || 'product'
  let suffix = 2
  while (taken.some((entry) => entry.id === candidate)) {
    candidate = `${base}-${suffix}`
    suffix += 1
  }
  return candidate
}

/**
 * Prototype stand-in for the products API. It lives in a store only so the
 * list and editor routes share one source; it becomes TanStack Query + MSW.
 */
export const useProductsStore = create<ProductsState>()((set, get) => {
  function syncChatbot() {
    set({ chatbot: { syncing: true, updatedAt: get().chatbot.updatedAt } })
    window.setTimeout(() => {
      set({
        chatbot: { syncing: false, updatedAt: productsNow.chatbotUpdatedAt },
      })
    }, CHATBOT_SYNC_MS)
  }

  return {
    products: initialProducts,
    chatbot: { syncing: false, updatedAt: initialChatbotUpdatedAt },
    recipeReminder: null,
    lastAddedId: null,
    notice: null,

    addProduct: (draft) => {
      const created: Product = {
        ...draft,
        id: slug(draft.name, get().products),
      }
      set((state) => ({
        products: [created, ...state.products],
        recipeReminder: created.hasRecipe ? null : created.id,
        lastAddedId: created.id,
        notice: {
          title: 'Product saved',
          description: created.onMenu
            ? `${created.name} is now on the menu.`
            : `${created.name} is saved and hidden from the menu.`,
        },
      }))
      syncChatbot()
      return created
    },

    updateProduct: (id, draft) => {
      set((state) => ({
        products: state.products.map((entry) =>
          entry.id === id ? { ...draft, id } : entry,
        ),
        notice: {
          title: 'Changes saved',
          description: `${draft.name} is up to date.`,
        },
      }))
      syncChatbot()
    },

    setOnMenu: (id, onMenu) => {
      set((state) => ({
        products: state.products.map((entry) =>
          entry.id === id ? { ...entry, onMenu } : entry,
        ),
      }))
      syncChatbot()
    },

    dismissRecipeReminder: () => set({ recipeReminder: null }),
    clearNotice: () => set({ notice: null }),
  }
})
