import { create } from 'zustand'
import { TODAY, stockOf } from '../inventory-model'
import { useInventoryStore } from '../inventory-store'
import {
  COUNTER,
  POSTED_TIME,
  SELECTED_LIMIT,
  SNAPSHOT_TIME,
  parseCount,
  reasonFor,
  resultOf,
} from './opname-model'
import type {
  OpnameReason,
  OpnameScope,
  OpnameSheet,
  SheetStatus,
} from './opname-model'

interface OpnameState {
  sheets: readonly OpnameSheet[]
  /** Starts a count from a snapshot of current stock and returns its id. */
  start: (scope: OpnameScope) => string
  setCounted: (id: string, ingredientId: string, counted: string) => void
  setReason: (
    id: string,
    ingredientId: string,
    reason: OpnameReason | null,
  ) => void
  setNote: (id: string, ingredientId: string, note: string) => void
  setStatus: (id: string, status: SheetStatus) => void
  /** Applies the counted amounts to stock and locks the sheet. */
  post: (id: string) => void
}

function mmdd(iso: string): string {
  const [, month, day] = iso.split('-')
  return `${month}${day}`
}

/** Ingredients a partial count covers: flagged first, then the highest value. */
export function suggestedIngredientIds(): string[] {
  const { ingredients, batches } = useInventoryStore.getState()
  return ingredients
    .map((entry) => {
      const stock = stockOf(entry, batches)
      return { id: entry.id, stock, value: stock * entry.costPerUnit }
    })
    .sort((a, b) => {
      const flagA = a.stock < 0 ? 1 : 0
      const flagB = b.stock < 0 ? 1 : 0
      return flagB - flagA || b.value - a.value
    })
    .slice(0, SELECTED_LIMIT)
    .map((item) => item.id)
}

function patchLine(
  sheets: readonly OpnameSheet[],
  id: string,
  ingredientId: string,
  change: Partial<OpnameSheet['lines'][number]>,
): OpnameSheet[] {
  return sheets.map((sheet) =>
    sheet.id !== id || sheet.status === 'posted' || sheet.status === 'reviewed'
      ? sheet
      : {
          ...sheet,
          lines: sheet.lines.map((line) =>
            line.ingredientId === ingredientId ? { ...line, ...change } : line,
          ),
        },
  )
}

/** Prototype stand-in for the opname API (becomes Query + MSW). */
export const useOpnameStore = create<OpnameState>()((set, get) => ({
  sheets: [],

  start: (scope) => {
    const { ingredients, batches } = useInventoryStore.getState()
    const ids =
      scope === 'full'
        ? ingredients.map((entry) => entry.id)
        : suggestedIngredientIds()
    const sequence = String(
      get().sheets.filter((sheet) => sheet.date === TODAY).length + 1,
    ).padStart(2, '0')
    const id = `SO-${mmdd(TODAY)}-${sequence}`
    const lines = ids.flatMap((ingredientId) => {
      const entry = ingredients.find((item) => item.id === ingredientId)
      if (!entry) return []
      const system = stockOf(entry, batches)
      return [
        {
          ingredientId,
          system,
          counted: '',
          reason: null,
          note: '',
          flagged: system < 0,
        },
      ]
    })
    set((state) => ({
      sheets: [
        {
          id,
          date: TODAY,
          scope,
          status: 'counting',
          snapshotTime: SNAPSHOT_TIME,
          postedTime: null,
          countedBy: COUNTER,
          lines,
        },
        ...state.sheets,
      ],
    }))
    return id
  },

  setCounted: (id, ingredientId, counted) =>
    set((state) => ({
      sheets: patchLine(state.sheets, id, ingredientId, { counted }),
    })),
  setReason: (id, ingredientId, reason) =>
    set((state) => ({
      sheets: patchLine(state.sheets, id, ingredientId, { reason }),
    })),
  setNote: (id, ingredientId, note) =>
    set((state) => ({
      sheets: patchLine(state.sheets, id, ingredientId, { note }),
    })),
  setStatus: (id, status) =>
    set((state) => ({
      sheets: state.sheets.map((sheet) =>
        sheet.id === id ? { ...sheet, status } : sheet,
      ),
    })),

  post: (id) => {
    const sheet = get().sheets.find((entry) => entry.id === id)
    if (!sheet) return
    const { ingredients, applyOpname } = useInventoryStore.getState()
    const byId = new Map(ingredients.map((entry) => [entry.id, entry]))
    const counts = sheet.lines.flatMap((line) => {
      const counted = parseCount(line.counted)
      return counted === null
        ? []
        : [{ ingredientId: line.ingredientId, counted }]
    })
    applyOpname(counts)
    set((state) => ({
      sheets: state.sheets.map((entry) =>
        entry.id === id
          ? {
              ...entry,
              status: 'posted',
              postedTime: POSTED_TIME,
              // Lock in the reason each line carries.
              lines: entry.lines.map((line) => ({
                ...line,
                reason: reasonFor(
                  line,
                  resultOf(line, byId.get(line.ingredientId)),
                ),
              })),
            }
          : entry,
      ),
    }))
  },
}))
