import { useMemo, useState } from 'react'
import { Controller, useController, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { DropdownField } from '#/components/ui/dropdown'
import { InputField } from '#/components/ui/input'
import { Modal } from '#/components/ui/modal'
import type { useCashierCatalog } from '#/hooks/use-cashier-operations'
import { useCreateAdditionalOrder } from '#/hooks/use-cashier-orders'
import type { CashierOrderDetail } from '#/lib/api/cashier-orders'
import type { MenuItem } from '#/lib/api/public-ordering'
import { apiErrorMessage } from '#/lib/api/errors'
import { additionalOrderSchema } from '../cashier.schema'
import { CashierRecommendations } from './cashier-recommendations'
import type { AdditionalOrderValues, DraftLine } from '../cashier.schema'

type AdditionalOrderModalProps = {
  tenantId: string
  order: CashierOrderDetail
  catalog: ReturnType<typeof useCashierCatalog>
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function AdditionalOrderModal({
  tenantId,
  order,
  catalog,
  open,
  onOpenChange,
}: AdditionalOrderModalProps) {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const additional = useCreateAdditionalOrder(tenantId)
  const form = useForm<AdditionalOrderValues>({
    resolver: zodResolver(additionalOrderSchema),
    mode: 'onTouched',
    defaultValues: { paymentMethod: 'cash', items: [] },
  })
  const { field: items } = useController({
    control: form.control,
    name: 'items',
  })
  const errors = form.formState.errors.items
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
  const paymentOptions = [
    { value: 'cash', label: 'Tunai' },
    {
      value: 'qris',
      label: 'QRIS',
      disabled: !catalog.data?.paymentMethods.find(
        (item) => item.method === 'qris',
      )?.enabled,
    },
  ]
  const addMenu = (item: MenuItem, recommendationRequestId?: string) =>
    items.onChange(
      items.value.some((line) => line.menu.id === item.id)
        ? items.value.map((line) =>
            line.menu.id === item.id
              ? {
                  ...line,
                  quantity: Math.min(20, line.quantity + 1),
                  recommendationRequestId:
                    line.recommendationRequestId ?? recommendationRequestId,
                }
              : line,
          )
        : [
            ...items.value,
            {
              menu: item,
              quantity: 1,
              note: '',
              optionChoiceIds: [],
              ...(recommendationRequestId ? { recommendationRequestId } : {}),
            },
          ],
    )
  const submit = form.handleSubmit((values) =>
    additional.mutate(
      {
        orderId: order.id,
        order: {
          paymentMethod: values.paymentMethod,
          items: values.items.map((line) => ({
            menuItemId: line.menu.id,
            quantity: line.quantity,
            ...(line.note ? { note: line.note } : {}),
            optionChoiceIds: line.optionChoiceIds,
            ...(line.recommendationRequestId
              ? { recommendationRequestId: line.recommendationRequestId }
              : {}),
          })),
        },
      },
      {
        onSuccess: () => {
          form.reset({ paymentMethod: values.paymentMethod, items: [] })
          onOpenChange(false)
          toast.success('Invoice tambahan berhasil dibuat.')
        },
        onError: (error) =>
          toast.error(
            apiErrorMessage(error, 'Pesanan tambahan belum tersimpan.'),
          ),
      },
    ),
  )

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Pesanan tambahan"
      description={`Invoice baru untuk ${order.tableName}. Identitas pelanggan disalin dari ${order.invoiceNumber}.`}
      size="wide"
      footer={
        <Button
          type="submit"
          form="additional-order-form"
          loading={additional.isPending}
        >
          Buat invoice baru
        </Button>
      }
    >
      <form
        id="additional-order-form"
        noValidate
        onSubmit={submit}
        className="space-y-5"
      >
        <Controller
          control={form.control}
          name="paymentMethod"
          render={({ field, fieldState }) => (
            <DropdownField
              label="Metode pembayaran"
              options={paymentOptions}
              value={field.value}
              onValueChange={field.onChange}
              error={fieldState.error?.message}
            />
          )}
        />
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
        {open ? (
          <CashierRecommendations
            tenantId={tenantId}
            catalog={catalog.data}
            cart={[
              ...new Set([
                ...order.items.map((item) => item.menuItemId),
                ...items.value.map((line) => line.menu.id),
              ]),
            ].sort()}
            onAdd={addMenu}
          />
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
              onClick={() => addMenu(item)}
            >
              <span className="block text-[13px] font-bold">{item.name}</span>
              <span className="mt-1 block text-[11px] text-muted-foreground">
                Rp {item.price.toLocaleString('id-ID')}
              </span>
            </button>
          ))}
        </div>
        <div className="space-y-3">
          {items.value.map((line, index) => (
            <DraftLineEditor
              key={line.menu.id}
              line={line}
              optionsError={errors?.[index]?.optionChoiceIds?.message}
              noteError={errors?.[index]?.note?.message}
              onChange={(next) =>
                items.onChange(
                  next.quantity <= 0
                    ? items.value.filter(
                        (item) => item.menu.id !== line.menu.id,
                      )
                    : items.value.map((item) =>
                        item.menu.id === line.menu.id ? next : item,
                      ),
                )
              }
            />
          ))}
          {errors?.message ? (
            <p className="text-[11px] font-medium text-destructive">
              {errors.message}
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  )
}

type DraftLineEditorProps = {
  line: DraftLine
  optionsError: string | undefined
  noteError: string | undefined
  onChange: (next: DraftLine) => void
}

function DraftLineEditor({
  line,
  optionsError,
  noteError,
  onChange,
}: DraftLineEditorProps) {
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
      {optionsError ? (
        <p className="text-[11px] font-medium text-destructive">
          {optionsError}
        </p>
      ) : null}
      <InputField
        label="Catatan (opsional)"
        value={line.note}
        error={noteError}
        onChange={(event) => onChange({ ...line, note: event.target.value })}
      />
    </div>
  )
}
