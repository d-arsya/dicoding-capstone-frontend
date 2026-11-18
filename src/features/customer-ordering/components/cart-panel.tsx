import type { ReactNode } from 'react'
import { ShoppingBag, Trash2 } from 'lucide-react'
import { Card } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { QuantityStepper } from '#/components/ui/quantity-stepper'
import type { PublicCatalog, PublicTable } from '#/lib/api/public-ordering'
import { findMenuItem, lineTotal } from '../cart'
import type { CartLine, CartTotals } from '../cart'
import { rupiah } from '../customer-format'

type CartPanelProps = {
  table: PublicTable
  catalog: PublicCatalog
  lines: CartLine[]
  totals: CartTotals
  onQuantityChange: (id: string, quantity: number) => void
  onEdit: (line: CartLine) => void
  onRemove: (id: string) => void
  /** The checkout form, rendered below the totals. */
  children: ReactNode
}

export function CartPanel({
  table,
  catalog,
  lines,
  totals,
  onQuantityChange,
  onEdit,
  onRemove,
  children,
}: CartPanelProps) {
  const totalQuantity = lines.reduce((total, line) => total + line.quantity, 0)
  return (
    <Card className="shadow-none">
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <span>
            <h2 className="text-[18px] font-bold">Pesanan Anda</h2>
            <p className="text-[11px] text-muted-foreground">{table.name}</p>
          </span>
          <ShoppingBag aria-hidden="true" className="text-primary" />
        </div>

        {lines.length === 0 ? (
          <FeedbackState
            className="mt-4 min-h-40"
            title="Keranjang kosong"
            description="Pilih menu untuk mulai memesan."
          />
        ) : (
          <div className="mt-4 divide-y divide-border">
            {lines.map((line) => {
              const item = findMenuItem(catalog, line.menuItemId)
              if (!item) return null
              const selectedNames = item.optionGroups
                .flatMap((group) => group.choices)
                .filter((choice) => line.optionChoiceIds.includes(choice.id))
                .map((choice) => choice.name)
              return (
                <div key={line.id} className="py-3 first:pt-0">
                  <div className="flex items-start gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-bold">
                        {item.name}
                      </span>
                      {selectedNames.length > 0 ? (
                        <span className="mt-0.5 block text-[10px] text-muted-foreground">
                          {selectedNames.join(' · ')}
                        </span>
                      ) : null}
                      {line.note ? (
                        <span className="mt-0.5 block text-[10px] italic text-muted-foreground">
                          “{line.note}”
                        </span>
                      ) : null}
                    </span>
                    <span className="text-[12px] font-bold">
                      {rupiah.format(lineTotal(item, line))}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        className="text-[10px] font-semibold text-primary underline"
                        onClick={() => onEdit(line)}
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        className="text-danger-foreground"
                        aria-label={`Hapus ${item.name}`}
                        onClick={() => onRemove(line.id)}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>
                    <QuantityStepper
                      value={line.quantity}
                      min={0}
                      max={Math.min(20, 100 - (totalQuantity - line.quantity))}
                      label={item.name}
                      onValueChange={(value) =>
                        onQuantityChange(line.id, value)
                      }
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div className="mt-4 space-y-2 rounded-2xl bg-muted p-4 text-[12px]">
          <PriceRow label="Subtotal" value={totals.subtotal} />
          <PriceRow
            label={`Pajak ${formatBps(totals.taxRateBps)}`}
            value={totals.taxAmount}
          />
          <div className="border-t border-border pt-2">
            <PriceRow label="Total" value={totals.grandTotal} strong />
          </div>
        </div>

        {children}
      </div>
    </Card>
  )
}

type PriceRowProps = { label: string; value: number; strong?: boolean }

function PriceRow({ label, value, strong = false }: PriceRowProps) {
  return (
    <div
      className={`flex justify-between gap-4 ${strong ? 'text-[14px] font-bold' : ''}`}
    >
      <span>{label}</span>
      <span>{rupiah.format(value)}</span>
    </div>
  )
}

function formatBps(value: number) {
  return `${(value / 100).toLocaleString('id-ID', { maximumFractionDigits: 2 })}%`
}
