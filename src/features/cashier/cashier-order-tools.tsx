import { useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Plus, Printer, QrCode, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { InputField, SelectField, TextareaField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import {
  confirmManualQris,
  createAdditionalOrder,
  voidCashierOrder,
} from '#/lib/api/cashier-orders'
import type {
  AdditionalOrderInput,
  CashierOrderDetail,
} from '#/lib/api/cashier-orders'
import {
  cashierOperationKeys,
  clearOperationKey,
  getCashierCatalog,
  stableOperationKey,
} from '#/lib/api/cashier-operations'
import type { MenuItem } from '#/lib/api/public-ordering'
import { apiErrorMessage } from '#/lib/api/errors'

interface DraftItem {
  menu: MenuItem
  quantity: number
  note: string
  optionChoiceIds: string[]
}

export function CashierOrderTools({
  tenantId,
  order,
  shiftOpen,
  onChanged,
}: {
  tenantId: string
  order: CashierOrderDetail
  shiftOpen: boolean
  onChanged: () => void
}) {
  const [additionalOpen, setAdditionalOpen] = useState(false)
  const [voidOpen, setVoidOpen] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'qris'>('cash')
  const [draft, setDraft] = useState<DraftItem[]>([])
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [ownerPin, setOwnerPin] = useState('')
  const [externalReference, setExternalReference] = useState('')
  const [qrisVerified, setQrisVerified] = useState(false)
  const catalog = useQuery({
    queryKey: cashierOperationKeys.catalog(tenantId),
    queryFn: getCashierCatalog,
    enabled:
      additionalOpen ||
      (order.source === 'cashier' && order.paymentMethod === 'qris'),
    staleTime: 30_000,
  })
  const menu = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id-ID')
    return (
      catalog.data?.categories
        .filter((category) => !categoryId || category.id === categoryId)
        .flatMap((category) => category.items)
        .filter((item) =>
          item.name.toLocaleLowerCase('id-ID').includes(query),
        ) ?? []
    )
  }, [catalog.data, categoryId, search])
  const additional = useMutation({
    mutationFn: () => {
      const invalid = draft.find((line) =>
        line.menu.optionGroups.some((group) => {
          const count = group.choices.filter((choice) =>
            line.optionChoiceIds.includes(choice.id),
          ).length
          return count < group.minSelections || count > group.maxSelections
        }),
      )
      if (invalid)
        throw new Error(`Pilihan untuk ${invalid.menu.name} belum lengkap.`)
      if (draft.length === 0) throw new Error('Tambahkan minimal satu menu.')
      const input: AdditionalOrderInput = {
        paymentMethod,
        items: draft.map((line) => ({
          menuItemId: line.menu.id,
          quantity: line.quantity,
          ...(line.note ? { note: line.note } : {}),
          optionChoiceIds: line.optionChoiceIds,
        })),
      }
      return createAdditionalOrder(
        order.id,
        input,
        stableOperationKey(`additional:${order.id}`),
      )
    },
    onSuccess: () => {
      clearOperationKey(`additional:${order.id}`)
      setDraft([])
      setAdditionalOpen(false)
      toast.success('Invoice tambahan berhasil dibuat.')
      onChanged()
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Pesanan tambahan belum tersimpan.')),
  })
  const voidOrder = useMutation({
    mutationFn: () =>
      voidCashierOrder(
        order.id,
        reason,
        ownerPin,
        stableOperationKey(`void:${order.id}`),
      ),
    onSuccess: () => {
      clearOperationKey(`void:${order.id}`)
      setVoidOpen(false)
      setReason('')
      setOwnerPin('')
      toast.success('Pesanan berhasil dibatalkan.')
      onChanged()
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'Pesanan belum dapat dibatalkan.')),
  })
  const qris = useMutation({
    mutationFn: () =>
      confirmManualQris(
        order.id,
        externalReference || undefined,
        stableOperationKey(`manual-qris:${order.id}`),
      ),
    onSuccess: () => {
      clearOperationKey(`manual-qris:${order.id}`)
      setQrisVerified(false)
      toast.success('Pembayaran QRIS dikonfirmasi.')
      onChanged()
    },
    onError: (error) =>
      toast.error(apiErrorMessage(error, 'QRIS belum dapat dikonfirmasi.')),
  })
  const canPrint = ['paid', 'processing', 'ready', 'delivered'].includes(
    order.status,
  )
  const canAdd = ['pending_payment', 'paid', 'processing', 'ready'].includes(
    order.status,
  )
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-2">
        {canAdd ? (
          <Button
            variant="outline"
            disabled={!shiftOpen}
            onClick={() => setAdditionalOpen(true)}
          >
            <Plus /> Tambah pesanan
          </Button>
        ) : null}
        {order.status === 'pending_payment' ? (
          <Button
            variant="destructive"
            disabled={!shiftOpen}
            onClick={() => setVoidOpen(true)}
          >
            <ShieldAlert /> Batalkan
          </Button>
        ) : null}
        {canPrint ? (
          <Button
            variant="outline"
            onClick={() => window.open(`/receipt/${order.id}`, '_blank')}
          >
            <Printer /> Cetak struk
          </Button>
        ) : null}
      </div>

      {order.source === 'cashier' &&
      order.paymentMethod === 'qris' &&
      order.paymentStatus === 'pending_payment' ? (
        <div className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4">
          <h3 className="text-[13px] font-bold">Pembayaran QRIS di kasir</h3>
          {catalog.data?.qris?.qrisUrl ? (
            <img
              src={catalog.data.qris.qrisUrl}
              alt="QRIS restoran"
              className="mx-auto max-h-52 rounded-xl border border-border bg-white object-contain p-2"
            />
          ) : (
            <p className="text-[11px] text-destructive">
              Instruksi QRIS belum tersedia. Muat ulang sebelum konfirmasi.
            </p>
          )}
          <InputField
            label="Referensi eksternal (opsional)"
            value={externalReference}
            maxLength={120}
            onChange={(event) => setExternalReference(event.target.value)}
          />
          <label className="flex items-start gap-2 text-[12px] leading-relaxed">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={qrisVerified}
              onChange={(event) => setQrisVerified(event.target.checked)}
            />
            Saya sudah memverifikasi nominal dan penerima di aplikasi merchant.
          </label>
          <Button
            className="w-full"
            disabled={!shiftOpen || !qrisVerified || !catalog.data?.qris}
            loading={qris.isPending}
            onClick={() => qris.mutate()}
          >
            <QrCode /> Sudah diverifikasi di aplikasi merchant
          </Button>
        </div>
      ) : null}

      {!shiftOpen && (canAdd || order.status === 'pending_payment') ? (
        <p className="text-[11px] font-medium text-warning-foreground">
          Buka shift untuk pembayaran, pembatalan, atau pesanan tambahan.
        </p>
      ) : null}

      <Modal
        open={voidOpen}
        onOpenChange={setVoidOpen}
        title="Batalkan pesanan"
        description="Hanya pesanan yang belum dibayar. Persetujuan menggunakan PIN Owner aktif."
        icon={<ShieldAlert />}
        footer={
          <Button
            variant="destructive"
            disabled={!reason.trim() || ownerPin.length !== 4}
            loading={voidOrder.isPending}
            onClick={() => voidOrder.mutate()}
          >
            Batalkan pesanan
          </Button>
        }
      >
        <div className="space-y-4">
          <TextareaField
            label="Alasan"
            value={reason}
            maxLength={200}
            onChange={(event) => setReason(event.target.value)}
          />
          <InputField
            label="PIN Owner"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            value={ownerPin}
            maxLength={4}
            onChange={(event) =>
              setOwnerPin(event.target.value.replace(/\D/g, '').slice(0, 4))
            }
          />
        </div>
      </Modal>

      <Modal
        open={additionalOpen}
        onOpenChange={setAdditionalOpen}
        title="Pesanan tambahan"
        description={`Invoice baru untuk ${order.tableName}. Identitas pelanggan disalin dari ${order.invoiceNumber}.`}
        size="wide"
        footer={
          <Button
            loading={additional.isPending}
            onClick={() => additional.mutate()}
          >
            Buat invoice baru
          </Button>
        }
      >
        <div className="space-y-5">
          <SelectField
            label="Metode pembayaran"
            value={paymentMethod}
            onChange={(event) =>
              setPaymentMethod(event.target.value as 'cash' | 'qris')
            }
          >
            <option value="cash">Tunai</option>
            <option
              value="qris"
              disabled={
                !catalog.data?.paymentMethods.find(
                  (item) => item.method === 'qris',
                )?.enabled
              }
            >
              QRIS
            </option>
          </SelectField>
          {catalog.isPending ? <p className="text-sm">Memuat menu…</p> : null}
          {catalog.isError ? (
            <div className="flex items-center justify-between gap-3 text-sm text-destructive">
              <span>Menu belum dapat dimuat.</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void catalog.refetch()}
              >
                Coba lagi
              </Button>
            </div>
          ) : null}
          <InputField
            label="Cari menu"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="flex gap-2 overflow-x-auto pb-1">
            <Button
              size="sm"
              variant={categoryId === null ? 'primary' : 'outline'}
              onClick={() => setCategoryId(null)}
            >
              Semua
            </Button>
            {catalog.data?.categories.map((category) => (
              <Button
                key={category.id}
                size="sm"
                variant={categoryId === category.id ? 'primary' : 'outline'}
                onClick={() => setCategoryId(category.id)}
              >
                {category.name}
              </Button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {menu.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={!item.effectiveAvailable}
                className="rounded-2xl border border-border p-3 text-left disabled:opacity-45"
                onClick={() =>
                  setDraft((current) => {
                    const existing = current.find(
                      (line) => line.menu.id === item.id,
                    )
                    return existing
                      ? current.map((line) =>
                          line.menu.id === item.id
                            ? {
                                ...line,
                                quantity: Math.min(20, line.quantity + 1),
                              }
                            : line,
                        )
                      : [
                          ...current,
                          {
                            menu: item,
                            quantity: 1,
                            note: '',
                            optionChoiceIds: [],
                          },
                        ]
                  })
                }
              >
                <span className="block text-[13px] font-bold">{item.name}</span>
                <span className="mt-1 block text-[11px] text-muted-foreground">
                  Rp {item.price.toLocaleString('id-ID')}
                </span>
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {draft.map((line) => (
              <DraftLine
                key={line.menu.id}
                line={line}
                onChange={(next) =>
                  setDraft((current) =>
                    next.quantity <= 0
                      ? current.filter((item) => item.menu.id !== line.menu.id)
                      : current.map((item) =>
                          item.menu.id === line.menu.id ? next : item,
                        ),
                  )
                }
              />
            ))}
          </div>
        </div>
      </Modal>
    </>
  )
}

function DraftLine({
  line,
  onChange,
}: {
  line: DraftItem
  onChange: (next: DraftItem) => void
}) {
  return (
    <div className="space-y-3 rounded-2xl border border-border p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-bold">{line.menu.name}</p>
        <div className="flex items-center gap-2">
          <Button
            size="icon"
            variant="outline"
            onClick={() => onChange({ ...line, quantity: line.quantity - 1 })}
          >
            −
          </Button>
          <span className="w-7 text-center text-sm font-bold">
            {line.quantity}
          </span>
          <Button
            size="icon"
            variant="outline"
            onClick={() =>
              onChange({ ...line, quantity: Math.min(20, line.quantity + 1) })
            }
          >
            +
          </Button>
        </div>
      </div>
      {line.menu.optionGroups.map((group) => (
        <fieldset key={group.id} className="space-y-2">
          <legend className="text-[11px] font-semibold text-muted-foreground">
            {group.name} ({group.minSelections}–{group.maxSelections})
          </legend>
          <div className="flex flex-wrap gap-2">
            {group.choices.map((choice) => {
              const checked = line.optionChoiceIds.includes(choice.id)
              return (
                <label
                  key={choice.id}
                  className="flex items-center gap-2 rounded-full border border-border px-3 py-2 text-[11px]"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const selectedInGroup = group.choices.filter((item) =>
                        line.optionChoiceIds.includes(item.id),
                      )
                      if (
                        !checked &&
                        selectedInGroup.length >= group.maxSelections
                      )
                        return
                      onChange({
                        ...line,
                        optionChoiceIds: checked
                          ? line.optionChoiceIds.filter(
                              (id) => id !== choice.id,
                            )
                          : [...line.optionChoiceIds, choice.id],
                      })
                    }}
                  />
                  {choice.name}
                </label>
              )
            })}
          </div>
        </fieldset>
      ))}
      <InputField
        label="Catatan (opsional)"
        value={line.note}
        maxLength={200}
        onChange={(event) => onChange({ ...line, note: event.target.value })}
      />
    </div>
  )
}
