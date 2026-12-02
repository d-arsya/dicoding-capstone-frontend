import { Plus, Sparkles } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { useCashierRecommendations } from '#/hooks/use-recommendation'
import type { MenuItem, PublicCatalog } from '#/lib/api/public-ordering'
import { recommendationReason } from '#/lib/recommendation-reason'

type CashierRecommendationsProps = {
  tenantId: string
  catalog: PublicCatalog | undefined
  cart: string[]
  onAdd: (item: MenuItem, requestId: string) => void
}

/** Saran tambahan untuk pesanan yang sedang diinput kasir (rencana-rekomendasi.md R3). */
export function CashierRecommendations({
  tenantId,
  catalog,
  cart,
  onAdd,
}: CashierRecommendationsProps) {
  const list = useCashierRecommendations(tenantId, cart, Boolean(catalog))
  const menu = new Map(
    (catalog?.categories ?? [])
      .flatMap((category) => category.items)
      .map((item) => [item.id, item]),
  )
  const items = (list.data?.items ?? []).flatMap((recommended) => {
    const item = menu.get(recommended.menuItemId)
    return item?.effectiveAvailable ? [{ recommended, item }] : []
  })
  const requestId = list.data?.requestId
  if (!requestId || !items.length) return null
  return (
    <section
      aria-label="Saran tambahan"
      className="rounded-2xl bg-muted/60 p-3"
    >
      <h3 className="flex items-center gap-2 text-[12px] font-semibold">
        <Sparkles aria-hidden="true" className="size-4 text-primary" /> Saran
        tambahan
      </h3>
      <ul className="mt-2 divide-y divide-border">
        {items.map(({ recommended, item }) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 py-2"
          >
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold">
                {item.name}
              </span>
              <span className="block text-[11px] text-muted-foreground">
                {recommendationReason(
                  recommended,
                  list.data?.mealTime ?? '',
                  (id) => menu.get(id)?.name,
                )}
              </span>
            </span>
            <Button
              size="sm"
              variant="outline"
              aria-label={`Tambah ${item.name}`}
              onClick={() => onAdd(item, requestId)}
            >
              <Plus /> Tambah
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
