import { useEffect, useRef } from 'react'
import { Plus, Sparkles } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { usePublicRecommendations } from '#/hooks/use-recommendation'
import type { MenuItem, PublicCatalog } from '#/lib/api/public-ordering'
import type {
  PublicRecommendationParams,
  RecommendationEvent,
} from '#/lib/api/recommendation'
import { cn } from '#/lib/utils'
import { findMenuItem } from '../cart'
import { rupiah } from '../customer-format'
import { recommendationReason } from '../recommendation-reason'

type RecommendationStripProps = {
  tableToken: string
  catalog: PublicCatalog
  params: PublicRecommendationParams
  title: string
  className?: string | undefined
  onAdd: (item: MenuItem, requestId: string) => void
  onEvents: (events: RecommendationEvent[]) => void
}

/**
 * Kartu rekomendasi (rencana-rekomendasi.md Fase R3). Tidak tampil apa pun bila
 * gagal dimuat, kosong, atau sesi termasuk kelompok pembanding.
 */
export function RecommendationStrip({
  tableToken,
  catalog,
  params,
  title,
  className,
  onAdd,
  onEvents,
}: RecommendationStripProps) {
  const list = usePublicRecommendations(tableToken, params)
  const reported = useRef<string | null>(null)
  const items = (list.data?.items ?? []).flatMap((recommended) => {
    const item = findMenuItem(catalog, recommended.menuItemId)
    return item?.effectiveAvailable ? [{ recommended, item }] : []
  })
  const requestId = list.data?.requestId

  // Satu event tampil per daftar yang benar-benar dirender.
  useEffect(() => {
    if (!requestId || !items.length || reported.current === requestId) return
    reported.current = requestId
    onEvents(
      items.map(({ item }) => ({
        requestId,
        menuItemId: item.id,
        type: 'tampil' as const,
      })),
    )
  }, [requestId, items, onEvents])

  if (!requestId || !items.length) return null
  const mealTime = list.data?.mealTime ?? ''
  const menuName = (id: string) => findMenuItem(catalog, id)?.name

  return (
    <section className={cn('space-y-2', className)} aria-label={title}>
      <h2 className="flex items-center gap-2 text-[14px] font-bold">
        <Sparkles aria-hidden="true" className="size-4 text-primary" />
        {title}
      </h2>
      <ul className="flex gap-3 overflow-x-auto pb-1">
        {items.map(({ recommended, item }) => (
          <li
            key={item.id}
            className="flex w-44 shrink-0 flex-col justify-between gap-2 rounded-2xl border border-border bg-card p-3"
          >
            <div>
              <p className="line-clamp-2 text-[13px] font-semibold">
                {item.name}
              </p>
              <p className="mt-0.5 text-[12px] text-muted-foreground">
                {rupiah.format(item.price)}
              </p>
              <p className="mt-1 text-[11px] font-medium text-primary">
                {recommendationReason(recommended, mealTime, menuName)}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onEvents([{ requestId, menuItemId: item.id, type: 'klik' }])
                onAdd(item, requestId)
              }}
            >
              <Plus /> Tambah
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
