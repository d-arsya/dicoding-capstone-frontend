import { create } from 'zustand'
import {
  freshCodes,
  initialTables,
  slugify,
  tablesNow,
} from './tables-fixtures'
import type { TableArea, TableRecord } from './tables-fixtures'

interface NewTable {
  name: string
  area: TableArea
  seats: number
}

interface TablesState {
  tables: readonly TableRecord[]
  regenerations: number
  addTable: (input: NewTable) => TableRecord
  markPrinted: (id: string) => void
  regenerate: (id: string, reason: string) => void
}

/**
 * Prototype stand-in for the tables API. Lives in a store only because the
 * list and detail routes must share it; it becomes TanStack Query + MSW.
 */
export const useTablesStore = create<TablesState>()((set, get) => ({
  tables: initialTables,
  regenerations: 0,

  addTable: ({ name, area, seats }) => {
    const created: TableRecord = {
      id: slugify(name),
      name: name.trim().toUpperCase(),
      area,
      seats,
      printed: false,
      code: freshCodes[get().tables.length % freshCodes.length] ?? 'xxxxxx',
      qrCreated: `Today, ${tablesNow.time} by ${tablesNow.actor}`,
      lastPrinted: null,
      regeneration: null,
    }
    set((state) => ({ tables: [...state.tables, created] }))
    return created
  },

  markPrinted: (id) =>
    set((state) => ({
      tables: state.tables.map((table) =>
        table.id === id
          ? {
              ...table,
              printed: true,
              lastPrinted: `Today, ${tablesNow.time} by ${tablesNow.actor}`,
            }
          : table,
      ),
    })),

  regenerate: (id, reason) =>
    set((state) => {
      const nextCode =
        freshCodes[state.regenerations % freshCodes.length] ?? 'xxxxxx'
      return {
        regenerations: state.regenerations + 1,
        tables: state.tables.map((table) =>
          table.id === id
            ? {
                ...table,
                code: nextCode,
                printed: false,
                qrCreated: `Today, ${tablesNow.time} by ${tablesNow.actor}`,
                lastPrinted: null,
                regeneration: {
                  reason,
                  oldCode: table.code,
                  turnedOffAt: tablesNow.time,
                },
              }
            : table,
        ),
      }
    }),
}))
