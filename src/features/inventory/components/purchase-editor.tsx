import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { InputField } from '#/components/ui/input'
import {
  useCreatePurchase,
  useIngredients,
  useUpdatePurchase,
} from '#/hooks/use-inventory'
import type { Purchase } from '#/lib/api/inventory'
import { apiErrorMessage } from '#/lib/api/errors'
import { purchaseSchema } from '../inventory.schema'
import type { PurchaseFormValues, PurchaseValues } from '../inventory.schema'
import { unitLabels } from '../inventory-format'
import { useInventorySession } from '../use-inventory-session'
import { MoneyField } from './money-field'

const emptyLine: PurchaseFormValues['items'][number] = {
  ingredientId: '',
  quantity: '1',
  totalCost: 0,
  expiresOn: '',
}

type PurchaseEditorProps = {
  purchase?: Purchase | undefined
  onSaved?: (() => void) | undefined
}

/** Creates a draft (then opens it) or edits `purchase` in place. */
export function PurchaseEditor({ purchase, onSaved }: PurchaseEditorProps) {
  const { tenantId } = useInventorySession()
  const navigate = useNavigate()
  const ingredients = useIngredients(tenantId, {
    page: 1,
    limit: 100,
    isActive: 'true',
  })
  const findIngredient = (id: string) =>
    ingredients.data?.items.find((item) => item.id === id)
  const form = useForm<PurchaseFormValues, unknown, PurchaseValues>({
    resolver: zodResolver(
      purchaseSchema((id) => Boolean(findIngredient(id)?.requiresExpiry)),
    ),
    mode: 'onTouched',
    defaultValues: {
      purchasedOn:
        purchase?.purchasedOn.slice(0, 10) ??
        new Date().toISOString().slice(0, 10),
      supplierName: purchase?.supplierName ?? '',
      referenceNumber: purchase?.referenceNumber ?? '',
      note: purchase?.note ?? '',
      items: purchase?.items.map((item) => ({
        ingredientId: item.ingredientId,
        quantity: String(item.quantity),
        totalCost: item.totalCost,
        expiresOn: item.expiresOn ?? '',
      })) ?? [emptyLine],
    },
  })
  const { errors } = form.formState
  const lines = useFieldArray({ control: form.control, name: 'items' })
  const items = form.watch('items')
  const create = useCreatePurchase(tenantId)
  const update = useUpdatePurchase(tenantId)
  const ingredientOptions = (ingredients.data?.items ?? []).map((item) => ({
    label: `${item.name} (${unitLabels[item.baseUnit]})`,
    value: item.id,
  }))

  const submit = form.handleSubmit((values) => {
    const input = {
      ...values,
      items: values.items.map(({ expiresOn, ...item }) => ({
        ...item,
        ...(expiresOn ? { expiresOn } : {}),
      })),
    }
    const onError = (error: Error) =>
      toast.error(apiErrorMessage(error, 'Pembelian gagal disimpan.'))
    if (purchase) {
      update.mutate(
        { id: purchase.id, ...input },
        {
          onSuccess: () => {
            toast.success('Pembelian diperbarui.')
            onSaved?.()
          },
          onError,
        },
      )
    } else {
      create.mutate(input, {
        onSuccess: (saved) => {
          toast.success('Pembelian disimpan sebagai draf.')
          void navigate({
            to: '/inventory/purchases/$purchaseId',
            params: { purchaseId: saved.id },
          })
        },
        onError,
      })
    }
  })

  return (
    <form noValidate onSubmit={submit} className="space-y-5">
      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Tanggal pembelian"
            type="date"
            error={errors.purchasedOn?.message}
            {...form.register('purchasedOn')}
          />
          <InputField
            label="Pemasok (opsional)"
            error={errors.supplierName?.message}
            {...form.register('supplierName')}
          />
          <InputField
            label="Nomor referensi (opsional)"
            error={errors.referenceNumber?.message}
            {...form.register('referenceNumber')}
          />
          <InputField
            label="Catatan (opsional)"
            error={errors.note?.message}
            {...form.register('note')}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Daftar bahan</CardTitle>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => lines.append(emptyLine)}
          >
            <Plus /> Tambah baris
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {lines.fields.map((line, index) => {
            const selected = findIngredient(items[index]?.ingredientId ?? '')
            const lineErrors = errors.items?.[index]
            return (
              <div
                key={line.id}
                className="grid gap-3 rounded-2xl border border-border p-4 md:grid-cols-4"
              >
                <Controller
                  control={form.control}
                  name={`items.${index}.ingredientId`}
                  render={({ field, fieldState }) => (
                    <DropdownField
                      label="Bahan"
                      placeholder="Pilih bahan"
                      options={ingredientOptions}
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value)
                        form.setValue(`items.${index}.expiresOn`, '')
                      }}
                      error={fieldState.error?.message}
                    />
                  )}
                />
                <InputField
                  label={`Jumlah${selected ? ` (${unitLabels[selected.baseUnit]})` : ''}`}
                  type="number"
                  error={lineErrors?.quantity?.message}
                  {...form.register(`items.${index}.quantity`)}
                />
                <Controller
                  control={form.control}
                  name={`items.${index}.totalCost`}
                  render={({ field, fieldState }) => (
                    <MoneyField
                      id={`purchase-line-${line.id}-cost`}
                      label="Total biaya (Rupiah)"
                      value={field.value}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                    />
                  )}
                />
                <div className="flex items-end gap-2">
                  <InputField
                    label={
                      selected?.requiresExpiry
                        ? 'Kedaluwarsa (wajib)'
                        : 'Kedaluwarsa'
                    }
                    type="date"
                    error={lineErrors?.expiresOn?.message}
                    {...form.register(`items.${index}.expiresOn`)}
                  />
                  {lines.fields.length > 1 ? (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label="Hapus baris"
                      onClick={() => lines.remove(index)}
                    >
                      ×
                    </Button>
                  ) : null}
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>
      <div className="flex justify-end">
        <Button type="submit" loading={create.isPending || update.isPending}>
          Simpan draf
        </Button>
      </div>
    </form>
  )
}
