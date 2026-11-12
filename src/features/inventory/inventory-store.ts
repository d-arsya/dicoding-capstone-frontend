import { create } from 'zustand'
import {
  initialBatches,
  initialIngredients,
  initialPurchases,
  prototypeClock,
} from './inventory-fixtures'
import { daysUntil, roundQty, stockOf } from './inventory-model'
import type {
  Batch,
  Ingredient,
  Purchase,
  PurchaseLine,
} from './inventory-model'

export interface PurchaseDraftLine {
  ingredientId: string
  quantity: number
  total: number
  expDate: string
}

export interface PurchaseDraft {
  supplier: string
  date: string
  receipt: string
  lines: PurchaseDraftLine[]
}

export interface DiscardRecord {
  batchId: string
  ingredientId: string
  amount: number
  loss: number
  note: string
}

interface InventoryState {
  ingredients: readonly Ingredient[]
  batches: readonly Batch[]
  purchases: readonly Purchase[]
  discards: readonly DiscardRecord[]
  /** Lines carried from a restock draft into the new-purchase form. */
  purchasePrefill: PurchaseDraft | null
  addPurchase: (draft: PurchaseDraft) => Purchase
  discardBatch: (batchId: string, amount: number, note: string) => void
  setUseFirst: (batchId: string, useFirst: boolean) => void
  setPurchasePrefill: (draft: PurchaseDraft | null) => void
  /** Sets stock to the counted amounts; losses come off the oldest batch first. */
  applyOpname: (
    counts: readonly { ingredientId: string; counted: number }[],
  ) => void
}

function mmdd(iso: string): string {
  const [, month, day] = iso.split('-')
  return `${month}${day}`
}

/**
 * Prototype stand-in for the inventory API. Purchases, the Warehouse and the
 * EXP check share it because a saved purchase changes all of them; it becomes
 * TanStack Query + MSW when the endpoints exist.
 */
export const useInventoryStore = create<InventoryState>()((set, get) => ({
  ingredients: initialIngredients,
  batches: initialBatches,
  purchases: initialPurchases,
  discards: [],
  purchasePrefill: null,

  addPurchase: (draft) => {
    const { purchases, ingredients } = get()
    const sameDay = purchases.filter((purchase) => purchase.date === draft.date)
    const sequence = String(sameDay.length + 1).padStart(2, '0')
    const id = `PO-${mmdd(draft.date)}-${sequence}`

    const lines: PurchaseLine[] = draft.lines.map((line, index) => ({
      ingredientId: line.ingredientId,
      batchId: `B-${mmdd(draft.date)}-${sequence}${index + 1}`,
      quantity: line.quantity,
      total: line.total,
      expDate: line.expDate,
    }))
    const newBatches: Batch[] = lines.map((line) => ({
      id: line.batchId,
      ingredientId: line.ingredientId,
      purchaseId: id,
      expDate: line.expDate,
      quantity: line.quantity,
      remaining: line.quantity,
      costPerUnit: Math.round(line.total / line.quantity),
      useFirst: false,
      discarded: false,
    }))
    const total = lines.reduce((sum, line) => sum + line.total, 0)
    const created: Purchase = {
      id,
      date: draft.date,
      time: prototypeClock.time,
      supplier: draft.supplier,
      receipt: draft.receipt.trim() === '' ? '—' : draft.receipt.trim(),
      itemsLabel: `${lines.length} ingredients`,
      total,
      addedBy: prototypeClock.actor,
      lines,
    }

    set({
      purchases: [created, ...purchases],
      batches: [...get().batches, ...newBatches],
      // The latest purchase price becomes the ingredient's cost per unit.
      ingredients: ingredients.map((entry) => {
        const line = lines.find((item) => item.ingredientId === entry.id)
        return line
          ? { ...entry, costPerUnit: Math.round(line.total / line.quantity) }
          : entry
      }),
      purchasePrefill: null,
    })
    return created
  },

  discardBatch: (batchId, amount, note) =>
    set((state) => {
      const target = state.batches.find((entry) => entry.id === batchId)
      if (!target) return state
      const taken = Math.min(amount, target.remaining)
      const record: DiscardRecord = {
        batchId,
        ingredientId: target.ingredientId,
        amount: taken,
        loss: Math.round(taken * target.costPerUnit),
        note,
      }
      return {
        discards: [record, ...state.discards],
        batches: state.batches.map((entry) => {
          if (entry.id !== batchId) return entry
          const remaining = roundQty(entry.remaining - taken)
          return { ...entry, remaining, discarded: remaining <= 0 }
        }),
      }
    }),

  setUseFirst: (batchId, useFirst) =>
    set((state) => ({
      batches: state.batches.map((entry) =>
        entry.id === batchId ? { ...entry, useFirst } : entry,
      ),
    })),

  setPurchasePrefill: (draft) => set({ purchasePrefill: draft }),

  applyOpname: (counts) =>
    set((state) => {
      let batches = state.batches
      const ingredients = state.ingredients.map((entry) => {
        const count = counts.find((item) => item.ingredientId === entry.id)
        if (!count) return entry
        const diff = roundQty(count.counted - stockOf(entry, batches))
        if (diff >= 0) {
          return { ...entry, offset: roundQty(entry.offset + diff) }
        }
        // A loss: take it from the oldest usable batches first.
        let left = -diff
        const order = batches
          .filter(
            (batch) =>
              batch.ingredientId === entry.id &&
              !batch.discarded &&
              batch.remaining > 0 &&
              daysUntil(batch.expDate) >= 0,
          )
          .sort((a, b) => a.expDate.localeCompare(b.expDate))
        const taken = new Map<string, number>()
        for (const batch of order) {
          if (left <= 0) break
          const take = Math.min(batch.remaining, left)
          taken.set(batch.id, take)
          left = roundQty(left - take)
        }
        batches = batches.map((batch) => {
          const take = taken.get(batch.id)
          if (take === undefined) return batch
          const remaining = roundQty(batch.remaining - take)
          return { ...batch, remaining, discarded: remaining <= 0 }
        })
        // Nothing left to take from: the balance goes negative instead.
        return left > 0
          ? { ...entry, offset: roundQty(entry.offset - left) }
          : entry
      })
      return { batches, ingredients }
    }),
}))
