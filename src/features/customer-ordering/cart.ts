import type {
  CreateOrderInput,
  MenuItem,
  PublicCatalog,
} from '#/lib/api/public-ordering'
import type { CartOperation } from '#/lib/api/chatbot'

const CART_VERSION = 1
const ORDER_HISTORY_VERSION = 1
const CART_TTL_MS = 24 * 60 * 60 * 1000
const CHECKOUT_TTL_MS = 30 * 60 * 1000
const ORDER_HISTORY_TTL_MS = 48 * 60 * 60 * 1000

export interface CartLine {
  id: string
  menuItemId: string
  optionChoiceIds: string[]
  note: string
  quantity: number
  /** Daftar rekomendasi asal baris ini, dikirim saat membuat pesanan. */
  recommendationRequestId?: string | undefined
}

interface StoredCart {
  version: number
  updatedAt: number
  lines: CartLine[]
}

interface PendingCheckout {
  createdAt: number
  idempotencyKey: string
  payload: CreateOrderInput
}

interface PendingProof {
  createdAt: number
  file: { name: string; size: number; type: string }
  storageKey: string
  idempotencyKey: string
}

interface StoredOrderHistory {
  version: number
  orders: Array<{ trackingToken: string; savedAt: number }>
}

export function loadCart(tableToken: string): CartLine[] {
  try {
    const value = localStorage.getItem(cartKey(tableToken))
    if (!value) return []
    const parsed = JSON.parse(value) as StoredCart
    if (
      parsed.version !== CART_VERSION ||
      !Array.isArray(parsed.lines) ||
      Date.now() - parsed.updatedAt > CART_TTL_MS
    ) {
      localStorage.removeItem(cartKey(tableToken))
      return []
    }
    return parsed.lines.filter(isCartLine)
  } catch {
    localStorage.removeItem(cartKey(tableToken))
    return []
  }
}

export function saveCart(tableToken: string, lines: CartLine[]) {
  if (lines.length === 0) {
    localStorage.removeItem(cartKey(tableToken))
    return
  }
  const value: StoredCart = {
    version: CART_VERSION,
    updatedAt: Date.now(),
    lines,
  }
  localStorage.setItem(cartKey(tableToken), JSON.stringify(value))
}

export function reconcileCart(lines: CartLine[], catalog: PublicCatalog) {
  const items = catalog.categories.flatMap((category) => category.items)
  const valid = lines.filter((line) => {
    const item = items.find((candidate) => candidate.id === line.menuItemId)
    return item ? item.effectiveAvailable && validSelections(item, line) : false
  })
  return { lines: valid, removed: lines.length - valid.length }
}

export function findMenuItem(catalog: PublicCatalog, menuItemId: string) {
  return catalog.categories
    .flatMap((category) => category.items)
    .find((item) => item.id === menuItemId)
}

export function lineTotal(item: MenuItem, line: CartLine) {
  const choices = item.optionGroups.flatMap((group) => group.choices)
  const optionTotal = line.optionChoiceIds.reduce(
    (total, id) =>
      total + (choices.find((choice) => choice.id === id)?.priceDelta ?? 0),
    0,
  )
  return (item.price + optionTotal) * line.quantity
}

export type CartTotals = ReturnType<typeof calculateTotals>

export function calculateTotals(lines: CartLine[], catalog: PublicCatalog) {
  const subtotal = lines.reduce((total, line) => {
    const item = findMenuItem(catalog, line.menuItemId)
    return total + (item ? lineTotal(item, line) : 0)
  }, 0)
  const taxRateBps = catalog.taxRate.rateBps
  const taxAmount = Math.floor((subtotal * taxRateBps + 5_000) / 10_000)
  return { subtotal, taxRateBps, taxAmount, grandTotal: subtotal + taxAmount }
}

export function cartLineId(
  menuItemId: string,
  optionChoiceIds: string[],
  note: string,
) {
  return [menuItemId, [...optionChoiceIds].sort().join(','), note.trim()].join(
    '|',
  )
}

/**
 * Terapkan operasi dari chatbot pada keranjang terkini (kontrak-chatbot.md 4.2).
 * Operasi dihitung ulang di sini, bukan menimpa keranjang, sehingga perubahan yang
 * dibuat pelanggan lewat layar selama balasan berjalan tidak hilang. `lineId` yang
 * sudah tidak ada diabaikan. Menu yang belum dikenal katalog lokal disimpan apa
 * adanya dan dilaporkan lewat `unknownMenu` agar katalog dimuat ulang (4.3).
 */
export function applyCartOperations(
  lines: CartLine[],
  operations: CartOperation[],
  catalog: PublicCatalog,
) {
  let cart = lines.map((line) => ({ ...line }))
  const merge = (next: CartLine) => {
    const existing = cart.find((line) => line.id === next.id)
    if (existing) {
      existing.quantity = Math.min(20, existing.quantity + next.quantity)
    } else {
      cart.push(next)
    }
  }
  const buildLine = (
    menuItemId: string,
    optionChoiceIds: string[],
    note: string,
    quantity: number,
  ): CartLine => {
    const options = [...optionChoiceIds].sort()
    const trimmed = note.trim()
    return {
      id: cartLineId(menuItemId, options, trimmed),
      menuItemId,
      optionChoiceIds: options,
      note: trimmed,
      quantity,
    }
  }

  for (const operation of operations) {
    if (operation.op === 'tambah') {
      merge(
        buildLine(
          operation.menuItemId,
          operation.optionChoiceIds,
          operation.note,
          operation.quantity,
        ),
      )
    } else if (operation.op === 'hapus') {
      cart = cart.filter((line) => line.id !== operation.lineId)
    } else {
      const line = cart.find((candidate) => candidate.id === operation.lineId)
      if (!line) continue
      cart = cart.filter((candidate) => candidate !== line)
      merge(
        buildLine(
          line.menuItemId,
          operation.optionChoiceIds ?? line.optionChoiceIds,
          operation.note ?? line.note,
          operation.quantity ?? line.quantity,
        ),
      )
    }
  }

  const known = (line: CartLine) =>
    Boolean(findMenuItem(catalog, line.menuItemId))
  const unknownMenu = cart.some((line) => !known(line))
  const reconciled = reconcileCart(cart.filter(known), catalog)
  return {
    lines: [...reconciled.lines, ...cart.filter((line) => !known(line))],
    removed: reconciled.removed,
    unknownMenu,
  }
}

export function checkoutAttempt(tableToken: string, payload: CreateOrderInput) {
  const key = checkoutKey(tableToken)
  try {
    const stored = sessionStorage.getItem(key)
    if (stored) {
      const parsed = JSON.parse(stored) as PendingCheckout
      if (
        Date.now() - parsed.createdAt <= CHECKOUT_TTL_MS &&
        JSON.stringify(parsed.payload) === JSON.stringify(payload)
      ) {
        return parsed.idempotencyKey
      }
    }
  } catch {
    sessionStorage.removeItem(key)
  }
  const pending: PendingCheckout = {
    createdAt: Date.now(),
    idempotencyKey: crypto.randomUUID(),
    payload,
  }
  sessionStorage.setItem(key, JSON.stringify(pending))
  return pending.idempotencyKey
}

export function clearCheckoutAttempt(tableToken: string) {
  sessionStorage.removeItem(checkoutKey(tableToken))
}

export function loadPendingProof(orderToken: string, file: File) {
  const key = proofKey(orderToken)
  try {
    const stored = sessionStorage.getItem(key)
    if (!stored) return null
    const parsed = JSON.parse(stored) as PendingProof
    const matches =
      Date.now() - parsed.createdAt <= CHECKOUT_TTL_MS &&
      parsed.file.name === file.name &&
      parsed.file.size === file.size &&
      parsed.file.type === file.type
    if (!matches) sessionStorage.removeItem(key)
    return matches
      ? {
          storageKey: parsed.storageKey,
          idempotencyKey: parsed.idempotencyKey,
        }
      : null
  } catch {
    sessionStorage.removeItem(key)
    return null
  }
}

export function savePendingProof(
  orderToken: string,
  file: File,
  attempt: { storageKey: string; idempotencyKey: string },
) {
  const pending: PendingProof = {
    createdAt: Date.now(),
    file: { name: file.name, size: file.size, type: file.type },
    ...attempt,
  }
  sessionStorage.setItem(proofKey(orderToken), JSON.stringify(pending))
}

export function clearPendingProof(orderToken: string) {
  sessionStorage.removeItem(proofKey(orderToken))
}

export function loadStoredOrderTokens(restaurantId: string) {
  try {
    const stored = localStorage.getItem(orderHistoryKey(restaurantId))
    if (!stored) return []
    const parsed = JSON.parse(stored) as StoredOrderHistory
    if (parsed.version !== ORDER_HISTORY_VERSION) {
      localStorage.removeItem(orderHistoryKey(restaurantId))
      return []
    }
    const valid = parsed.orders.filter(
      (entry) =>
        typeof entry.trackingToken === 'string' &&
        Date.now() - entry.savedAt <= ORDER_HISTORY_TTL_MS,
    )
    if (valid.length !== parsed.orders.length) {
      saveStoredOrderHistory(restaurantId, valid)
    }
    return valid.map((entry) => entry.trackingToken)
  } catch {
    localStorage.removeItem(orderHistoryKey(restaurantId))
    return []
  }
}

export function rememberOrder(restaurantId: string, trackingToken: string) {
  const current = loadStoredOrderTokens(restaurantId).filter(
    (token) => token !== trackingToken,
  )
  saveStoredOrderHistory(restaurantId, [
    { trackingToken, savedAt: Date.now() },
    ...current.map((token) => ({ trackingToken: token, savedAt: Date.now() })),
  ])
}

export function forgetOrder(restaurantId: string, trackingToken: string) {
  const remaining = loadStoredOrderTokens(restaurantId).filter(
    (token) => token !== trackingToken,
  )
  saveStoredOrderHistory(
    restaurantId,
    remaining.map((token) => ({ trackingToken: token, savedAt: Date.now() })),
  )
}

function validSelections(item: MenuItem, line: CartLine) {
  const selected = new Set(line.optionChoiceIds)
  const choiceIds = new Set(
    item.optionGroups.flatMap((group) =>
      group.choices.map((choice) => choice.id),
    ),
  )
  if (line.optionChoiceIds.some((id) => !choiceIds.has(id))) return false
  return item.optionGroups.every((group) => {
    const count = group.choices.filter((choice) =>
      selected.has(choice.id),
    ).length
    return count >= group.minSelections && count <= group.maxSelections
  })
}

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== 'object') return false
  const line = value as Partial<CartLine>
  return (
    typeof line.id === 'string' &&
    typeof line.menuItemId === 'string' &&
    Array.isArray(line.optionChoiceIds) &&
    line.optionChoiceIds.every((id) => typeof id === 'string') &&
    typeof line.note === 'string' &&
    Number.isInteger(line.quantity) &&
    Number(line.quantity) > 0 &&
    Number(line.quantity) <= 20 &&
    (line.recommendationRequestId === undefined ||
      typeof line.recommendationRequestId === 'string')
  )
}

const cartKey = (tableToken: string) => `tumbass:cart:v1:${tableToken}`
const checkoutKey = (tableToken: string) => `tumbass:checkout:v1:${tableToken}`
const proofKey = (orderToken: string) => `tumbass:proof:v1:${orderToken}`
const orderHistoryKey = (restaurantId: string) =>
  `tumbass:orders:v1:${restaurantId}`

function saveStoredOrderHistory(
  restaurantId: string,
  orders: StoredOrderHistory['orders'],
) {
  if (orders.length === 0) {
    localStorage.removeItem(orderHistoryKey(restaurantId))
    return
  }
  localStorage.setItem(
    orderHistoryKey(restaurantId),
    JSON.stringify({
      version: ORDER_HISTORY_VERSION,
      orders: orders.slice(0, 20),
    }),
  )
}
