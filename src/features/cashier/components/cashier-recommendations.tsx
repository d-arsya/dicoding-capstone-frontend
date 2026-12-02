import { Sparkles } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { useCashierRecommendations } from '#/hooks/use-recommendation'
import type { MenuItem, PublicCatalog } from '#/lib/api/public-ordering'
import { recommendationReason } from '#/features/customer-ordering/recommendation-reason'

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
    <div className="rounded-2xl bg-muted/60 p-3">
      <p className="flex items-center gap-2 text-[12px] font-semibold">
        <Sparkles className="size-4 text-primary" /> Saran tambahan
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map(({ recommended, item }) => (
          <Button
            key={item.id}
            size="sm"
            variant="outline"
            onClick={() => onAdd(item, requestId)}
          >
            + {item.name}
            <span className="text-[11px] font-normal text-muted-foreground">
              {recommendationReason(
                recommended,
                list.data?.mealTime ?? '',
                (id) => menu.get(id)?.name,
              )}
            </span>
          </Button>
        ))}
      </div>
    </div>
  )
}
