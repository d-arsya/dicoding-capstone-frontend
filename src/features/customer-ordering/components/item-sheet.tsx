import { useController, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, Utensils } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '#/components/ui/alert'
import { Button } from '#/components/ui/button'
import { TextareaField } from '#/components/ui/input'
import { Drawer } from '#/components/ui/modal'
import { QuantityStepper } from '#/components/ui/quantity-stepper'
import type { MenuItem } from '#/lib/api/public-ordering'
import { cartLineId } from '../cart'
import type { CartLine } from '../cart'
import { rupiah } from '../customer-format'
import { cartItemSchema } from '../customer-ordering.schema'
import type { CartItemValues } from '../customer-ordering.schema'

type ItemSheetProps = {
  item: MenuItem | null
  editingLine: CartLine | null
  cartQuantity: number
  onClose: () => void
  onSave: (line: CartLine) => void
}

export function ItemSheet({
  item,
  editingLine,
  cartQuantity,
  onClose,
  onSave,
}: ItemSheetProps) {
  return (
    <Drawer
      open={Boolean(item)}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={item?.name ?? 'Pilih menu'}
      description={item?.description ?? undefined}
    >
      {item ? (
        <ItemOptionsForm
          key={`${item.id}:${editingLine?.id ?? 'new'}`}
          item={item}
          initialLine={editingLine}
          cartQuantity={cartQuantity}
          onSave={onSave}
        />
      ) : null}
    </Drawer>
  )
}

type ItemOptionsFormProps = {
  item: MenuItem
  initialLine: CartLine | null
  cartQuantity: number
  onSave: (line: CartLine) => void
}

function ItemOptionsForm({
  item,
  initialLine,
  cartQuantity,
  onSave,
}: ItemOptionsFormProps) {
  const form = useForm<CartItemValues>({
    resolver: zodResolver(cartItemSchema(item)),
    mode: 'onTouched',
    defaultValues: {
      optionChoiceIds: initialLine?.optionChoiceIds ?? [],
      note: initialLine?.note ?? '',
      quantity: initialLine?.quantity ?? 1,
    },
  })
  const { errors } = form.formState
  const { field: selected } = useController({
    control: form.control,
    name: 'optionChoiceIds',
  })
  const { field: quantity } = useController({
    control: form.control,
    name: 'quantity',
  })
  const choicePrice = item.optionGroups
    .flatMap((group) => group.choices)
    .filter((choice) => selected.value.includes(choice.id))
    .reduce((total, choice) => total + choice.priceDelta, 0)

  function toggle(group: MenuItem['optionGroups'][number], choiceId: string) {
    const current = selected.value
    const selectedInGroup = group.choices
      .filter((choice) => current.includes(choice.id))
      .map((choice) => choice.id)
    let next: string[]
    if (current.includes(choiceId)) {
      next = current.filter((id) => id !== choiceId)
    } else if (group.maxSelections === 1) {
      next = [
        ...current.filter((id) => !selectedInGroup.includes(id)),
        choiceId,
      ]
    } else if (selectedInGroup.length >= group.maxSelections) {
      form.setError('optionChoiceIds', {
        message: `Maksimal ${group.maxSelections} pilihan untuk ${group.name}.`,
      })
      return
    } else {
      next = [...current, choiceId]
    }
    selected.onChange(next)
    form.clearErrors('optionChoiceIds')
  }

  const submit = form.handleSubmit((values) => {
    const optionChoiceIds = [...values.optionChoiceIds].sort()
    const note = values.note.trim()
    onSave({
      id: cartLineId(item.id, optionChoiceIds, note),
      menuItemId: item.id,
      optionChoiceIds,
      note,
      quantity: values.quantity,
    })
  })

  return (
    <form noValidate onSubmit={submit}>
      <div className="flex items-center gap-3 rounded-[var(--radius-xl)] bg-primary-soft p-4">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-card text-primary">
          <Utensils aria-hidden="true" />
        </span>
        <span>
          <span className="block text-[15px] font-bold">
            {rupiah.format(item.price)}
          </span>
          <span className="text-[11px] text-muted-foreground">Harga dasar</span>
        </span>
      </div>

      {item.optionGroups.map((group) => (
        <fieldset key={group.id} className="mt-5">
          <legend className="text-[14px] font-bold">
            {group.name}
            {group.minSelections > 0 ? (
              <span className="ml-2 rounded-full bg-danger-soft px-2 py-1 text-[9px] font-bold text-danger-foreground uppercase">
                Wajib
              </span>
            ) : null}
          </legend>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Pilih {group.minSelections}–{group.maxSelections}
          </p>
          <div className="mt-3 grid gap-2">
            {group.choices.map((choice) => {
              const checked = selected.value.includes(choice.id)
              return (
                <button
                  key={choice.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  className={`flex min-h-12 items-center gap-3 rounded-2xl border px-4 text-left ${
                    checked
                      ? 'border-secondary bg-secondary-soft'
                      : 'border-border bg-card'
                  }`}
                  onClick={() => toggle(group, choice.id)}
                >
                  <span
                    className={`flex size-5 items-center justify-center rounded-md border ${
                      checked
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border'
                    }`}
                  >
                    {checked ? (
                      <Check aria-hidden="true" className="size-3.5" />
                    ) : null}
                  </span>
                  <span className="flex-1 text-[13px] font-semibold">
                    {choice.name}
                  </span>
                  {choice.priceDelta !== 0 ? (
                    <span className="text-[11px] text-muted-foreground">
                      +{rupiah.format(choice.priceDelta)}
                    </span>
                  ) : null}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}

      <TextareaField
        id="item-note"
        className="mt-2"
        label="Catatan untuk dapur"
        placeholder="Contoh: tidak pedas"
        error={errors.note?.message}
        {...form.register('note')}
      />

      {errors.optionChoiceIds?.message ? (
        <Alert className="mt-4" variant="danger">
          <AlertTitle>Pilihan belum lengkap</AlertTitle>
          <AlertDescription>{errors.optionChoiceIds.message}</AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-5 flex items-center gap-3">
        <QuantityStepper
          value={quantity.value}
          min={1}
          max={Math.min(20, Math.max(1, 100 - cartQuantity))}
          onValueChange={quantity.onChange}
        />
        <Button type="submit" className="flex-1">
          {initialLine ? 'Simpan perubahan' : 'Tambah'} ·{' '}
          {rupiah.format((item.price + choicePrice) * quantity.value)}
        </Button>
      </div>
    </form>
  )
}
