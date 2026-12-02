import { useState } from 'react'
import { ArrowDown, ArrowUp, Sparkles, X } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField } from '#/components/ui/input'
import { Skeleton } from '#/components/ui/skeleton'
import { useMenuItems } from '#/hooks/use-menu'
import {
  useRecommendationSettings,
  useSetMenuRecommendation,
} from '#/hooks/use-recommendation'
import type { MenuItem } from '#/lib/api/master-data'
import { apiErrorMessage } from '#/lib/api/errors'
import { formatRupiah } from '#/lib/format'
import { MAX_COMPANIONS } from './recommendation-copy'

type ProductRecommendationProps = {
  tenantId: string
  product: MenuItem
}

type Draft = {
  featured: boolean
  companions: Array<{ id: string; name: string }>
}

/**
 * Kurasi rekomendasi satu menu: tandai Andalan dan pilih pendamping (urut
 * prioritas). Pendamping selalu tampil paling atas di rekomendasi menu ini.
 */
export function ProductRecommendation({
  tenantId,
  product,
}: ProductRecommendationProps) {
  const settings = useRecommendationSettings(tenantId)
  const save = useSetMenuRecommendation(tenantId)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [search, setSearch] = useState('')
  const results = useMenuItems(tenantId, { page: 1, limit: 8, search })

  if (settings.isPending) return <Skeleton className="mt-5 h-48" />
  if (settings.isError) {
    return (
      <FeedbackState
        className="mt-5"
        variant="error"
        title="Pengaturan rekomendasi tidak dapat dimuat"
        description={apiErrorMessage(
          settings.error,
          'Periksa koneksi lalu coba lagi.',
        )}
        action={
          <Button size="sm" onClick={() => void settings.refetch()}>
            Coba lagi
          </Button>
        }
      />
    )
  }

  const saved = settings.data.menus.find(
    (menu) => menu.menuItemId === product.id,
  )
  const current: Draft = draft ?? {
    featured: settings.data.featuredIds.includes(product.id),
    companions: (saved?.companionIds ?? []).map((id) => ({
      id,
      name: settings.data.menuNames[id] ?? 'Menu',
    })),
  }
  const chosen = new Set(current.companions.map((item) => item.id))
  const full = current.companions.length >= MAX_COMPANIONS
  const update = (next: Partial<Draft>) => setDraft({ ...current, ...next })
  const candidates = (results.data?.items ?? []).filter(
    (item) => item.id !== product.id && item.isActive,
  )
  const move = (index: number, offset: number) => {
    const companions = [...current.companions]
    const [item] = companions.splice(index, 1)
    if (!item) return
    companions.splice(index + offset, 0, item)
    update({ companions })
  }

  return (
    <Card className="mt-5">
      <CardContent>
        <div className="flex items-center gap-3">
          <Sparkles aria-hidden="true" className="size-5 text-primary" />
          <div>
            <h2 className="font-bold">Rekomendasi</h2>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Atur cara menu ini ditawarkan kepada pelanggan di halaman menu,
              keranjang, asisten chat, dan kasir.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div className="space-y-5">
            <label className="flex items-start gap-3 text-[13px]">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={current.featured}
                onChange={(event) => update({ featured: event.target.checked })}
              />
              <span>
                <span className="block font-semibold">Menu Andalan</span>
                <span className="block text-[12px] text-muted-foreground">
                  Ditawarkan di halaman menu dan asisten chat dengan alasan
                  &quot;Andalan kami&quot;.
                </span>
              </span>
            </label>

            <div>
              <p className="text-[13px] font-semibold">
                Pendamping ({current.companions.length}/{MAX_COMPANIONS})
              </p>
              <p className="text-[12px] text-muted-foreground">
                Ditawarkan paling atas saat menu ini ada di keranjang, dengan
                alasan &quot;Cocok dengan {product.name}&quot;. Urutan
                menentukan prioritas.
              </p>
              {current.companions.length ? (
                <ol className="mt-2 space-y-2">
                  {current.companions.map((item, index) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-[13px]"
                    >
                      <span>
                        {index + 1}. {item.name}
                      </span>
                      <span className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Naikkan ${item.name}`}
                          disabled={index === 0}
                          onClick={() => move(index, -1)}
                        >
                          <ArrowUp />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Turunkan ${item.name}`}
                          disabled={index === current.companions.length - 1}
                          onClick={() => move(index, 1)}
                        >
                          <ArrowDown />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Hapus ${item.name}`}
                          onClick={() =>
                            update({
                              companions: current.companions.filter(
                                (other) => other.id !== item.id,
                              ),
                            })
                          }
                        >
                          <X />
                        </Button>
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-[12px] text-muted-foreground">
                  Belum ada pendamping. Rekomendasi memakai aturan kategori dan
                  menu terlaris.
                </p>
              )}
            </div>
          </div>

          <div>
            <InputField
              label="Cari menu pendamping"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              disabled={full}
            />
            {full ? (
              <p className="mt-2 text-[12px] text-muted-foreground">
                Maksimal {MAX_COMPANIONS} pendamping.
              </p>
            ) : !search.trim() ? (
              <p className="mt-2 text-[12px] text-muted-foreground">
                Ketik nama menu untuk menambah pendamping.
              </p>
            ) : results.isPending ? (
              <Skeleton className="mt-2 h-24" />
            ) : results.isError ? (
              <p
                role="alert"
                className="mt-2 text-[12px] text-danger-foreground"
              >
                {apiErrorMessage(results.error, 'Menu gagal dicari.')}
              </p>
            ) : candidates.length === 0 ? (
              <p className="mt-2 text-[12px] text-muted-foreground">
                Tidak ada menu aktif yang cocok.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {candidates.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 py-2 text-[13px]"
                  >
                    <span>
                      {item.name}{' '}
                      <span className="text-muted-foreground">
                        {formatRupiah(item.price)}
                      </span>
                    </span>
                    {chosen.has(item.id) ? (
                      <Badge variant="neutral">Dipilih</Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          update({
                            companions: [
                              ...current.companions,
                              { id: item.id, name: item.name },
                            ],
                          })
                        }
                      >
                        Tambah
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-border pt-4">
          {draft ? (
            <Button variant="outline" onClick={() => setDraft(null)}>
              Batal
            </Button>
          ) : null}
          <Button
            disabled={!draft}
            loading={save.isPending}
            onClick={() =>
              save.mutate(
                {
                  menuItemId: product.id,
                  featured: current.featured,
                  companionIds: current.companions.map((item) => item.id),
                },
                {
                  onSuccess: () => {
                    setDraft(null)
                    toast.success('Rekomendasi menu disimpan.')
                  },
                  onError: (error) =>
                    toast.error(
                      apiErrorMessage(error, 'Rekomendasi gagal disimpan.'),
                    ),
                },
              )
            }
          >
            Simpan rekomendasi
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
