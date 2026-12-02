import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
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
import { recommendationReason } from '#/lib/recommendation-reason'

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
  const anchor = useRef<HTMLDivElement>(null)
  const seen = useSeen(anchor)
  // Keranjang juga dipasang di sidebar desktop yang tersembunyi di ponsel; daftar baru
  // diminta dan dicatat setelah strip benar-benar terlihat.
  const list = usePublicRecommendations(tableToken, params, seen)
  const reported = useRef<string | null>(null)
  const items = (list.data?.items ?? []).flatMap((recommended) => {
    const item = findMenuItem(catalog, recommended.menuItemId)
    return item?.effectiveAvailable ? [{ recommended, item }] : []
  })
  const requestId = list.data?.requestId

  // Satu event tampil per daftar yang benar-benar dirender.
  useEffect(() => {
    if (!seen || !requestId || !items.length || reported.current === requestId)
      return
    reported.current = requestId
    onEvents(
      items.map(({ item }) => ({
        requestId,
        menuItemId: item.id,
        type: 'tampil' as const,
      })),
    )
  }, [seen, requestId, items, onEvents])

  if (!requestId || !items.length)
    return <div ref={anchor} aria-hidden="true" className="h-px" />
  const mealTime = list.data?.mealTime ?? ''
  const menuName = (id: string) => findMenuItem(catalog, id)?.name

  return (
    <section
      ref={anchor}
      className={cn('space-y-2', className)}
      aria-label={title}
    >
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

/** True setelah elemen pernah terlihat; elemen `display: none` tidak pernah terlihat. */
function useSeen(ref: RefObject<HTMLElement | null>) {
  const [seen, setSeen] = useState(
    () => typeof IntersectionObserver === 'undefined',
  )
  useEffect(() => {
    const element = ref.current
    if (seen || !element) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setSeen(true)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, seen])
  return seen
}
