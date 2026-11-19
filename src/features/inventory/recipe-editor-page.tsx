import { Controller, useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '#/components/layout/page-header'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { DropdownField } from '#/components/ui/dropdown'
import { FeedbackState } from '#/components/ui/feedback-state'
import { InputField } from '#/components/ui/input'
import {
  useIngredients,
  useMenuRecipe,
  useRecipeMenus,
  useReplaceMenuRecipe,
} from '#/hooks/use-inventory'
import type {
  Ingredient,
  MenuRecipe,
  MenuRecipeInput,
} from '#/lib/api/inventory'
import type { MenuItem } from '#/lib/api/master-data'
import { apiErrorMessage } from '#/lib/api/errors'
import { InventoryLoadError, InventoryLoading } from './components/query-states'
import { recipeSchema } from './inventory.schema'
import type { RecipeFormValues, RecipeValues } from './inventory.schema'
import { unitLabels } from './inventory-format'
import { UnavailablePage } from './unavailable-page'
import { useInventorySession } from './use-inventory-session'

export function RecipeEditorPage({ recipeId }: { recipeId: string }) {
  const { tenantId, isAdmin } = useInventorySession()
  const recipe = useMenuRecipe(tenantId, recipeId, isAdmin)
  const ingredients = useIngredients(
    tenantId,
    { page: 1, limit: 100, isActive: 'true' },
    isAdmin,
  )
  const menus = useRecipeMenus(tenantId, isAdmin)
  // Owned here, not by the form: a save bumps the revision and remounts it.
  const save = useReplaceMenuRecipe(tenantId, recipeId)
  if (!isAdmin)
    return (
      <UnavailablePage
        title="Resep"
        detail="Resep hanya dapat diakses oleh Admin."
      />
    )
  if (recipe.isPending || ingredients.isPending || menus.isPending)
    return <InventoryLoading />
  if (recipe.isError || ingredients.isError || menus.isError)
    return (
      <InventoryLoadError
        onRetry={() => {
          void recipe.refetch()
          void ingredients.refetch()
          void menus.refetch()
        }}
      />
    )
  const menu = menus.data.items.find((item) => item.id === recipeId)
  if (!menu)
    return (
      <FeedbackState
        title="Menu tidak ditemukan"
        description="Menu mungkin sudah dihapus atau tidak aktif."
      />
    )
  return (
    <RecipeForm
      key={recipe.data.revision}
      menu={menu}
      recipe={recipe.data}
      ingredients={ingredients.data.items}
      saving={save.isPending}
      onSave={(input) =>
        save.mutate(input, {
          onSuccess: () =>
            toast.success(
              input.components.length === 0
                ? 'BOM dihapus.'
                : 'Resep disimpan.',
            ),
          onError: (error) =>
            toast.error(apiErrorMessage(error, 'Resep gagal disimpan.')),
        })
      }
    />
  )
}

type RecipeFormProps = {
  menu: MenuItem
  recipe: MenuRecipe
  ingredients: Ingredient[]
  saving: boolean
  onSave: (input: MenuRecipeInput) => void
}

function RecipeForm({
  menu,
  recipe,
  ingredients,
  saving,
  onSave,
}: RecipeFormProps) {
  const form = useForm<RecipeFormValues, unknown, RecipeValues>({
    resolver: zodResolver(recipeSchema),
    mode: 'onTouched',
    defaultValues: {
      components: recipe.components.map((item) => ({
        ingredientId: item.ingredientId,
        quantity: String(item.quantity),
      })),
      adjustments: recipe.optionAdjustments.map((item) => ({
        optionChoiceId: item.optionChoiceId,
        ingredientId: item.ingredientId,
        quantityDelta: String(item.quantityDelta),
      })),
    },
  })
  const { errors } = form.formState
  const components = useFieldArray({
    control: form.control,
    name: 'components',
  })
  const adjustments = useFieldArray({
    control: form.control,
    name: 'adjustments',
  })
  const choiceOptions = menu.optionGroups.flatMap((group) =>
    group.choices.map((choice) => ({
      label: `${group.name} — ${choice.name}`,
      value: choice.id,
    })),
  )

  const submit = form.handleSubmit((values) => {
    if (
      values.components.length === 0 &&
      recipe.inventoryTracked &&
      !window.confirm('Hapus BOM menu ini?')
    )
      return
    const groups = new Map<
      string,
      { ingredientId: string; quantityDelta: number }[]
    >()
    for (const { optionChoiceId, ...component } of values.adjustments) {
      if (component.quantityDelta === 0) continue
      groups.set(optionChoiceId, [
        ...(groups.get(optionChoiceId) ?? []),
        component,
      ])
    }
    onSave({
      expectedRevision: recipe.revision,
      components: values.components,
      optionAdjustments:
        values.components.length === 0
          ? []
          : [...groups].map(([optionChoiceId, items]) => ({
              optionChoiceId,
              components: items,
            })),
    })
  })

  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[
          { label: 'Resep', to: '/inventory/recipes' },
          { label: menu.name },
        ]}
        title={menu.name}
        subtitle={`Revisi ${recipe.revision}`}
      />
      <form noValidate onSubmit={submit} className="space-y-5">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Komponen dasar</CardTitle>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                components.append({ ingredientId: '', quantity: '1' })
              }
            >
              <Plus /> Tambah
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {components.fields.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Tidak ada komponen. Menyimpan kondisi ini akan menghapus BOM.
              </p>
            ) : (
              components.fields.map((line, index) => (
                <div
                  key={line.id}
                  className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
                >
                  <Controller
                    control={form.control}
                    name={`components.${index}.ingredientId`}
                    render={({ field, fieldState }) => (
                      <DropdownField
                        ariaLabel="Bahan resep"
                        placeholder="Pilih bahan"
                        options={ingredients.map((item) => ({
                          label: `${item.name} (${unitLabels[item.baseUnit]})`,
                          value: item.id,
                        }))}
                        value={field.value}
                        onValueChange={field.onChange}
                        error={fieldState.error?.message}
                      />
                    )}
                  />
                  <InputField
                    aria-label="Jumlah bahan"
                    type="number"
                    error={errors.components?.[index]?.quantity?.message}
                    {...form.register(`components.${index}.quantity`)}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Hapus komponen"
                    onClick={() => components.remove(index)}
                  >
                    ×
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Penyesuaian opsi</CardTitle>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                adjustments.append({
                  optionChoiceId: '',
                  ingredientId: '',
                  quantityDelta: '1',
                })
              }
            >
              <Plus /> Tambah
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {adjustments.fields.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Tidak ada penyesuaian opsi.
              </p>
            ) : (
              adjustments.fields.map((line, index) => (
                <div
                  key={line.id}
                  className="grid gap-3 md:grid-cols-[1fr_1fr_1fr_auto]"
                >
                  <Controller
                    control={form.control}
                    name={`adjustments.${index}.optionChoiceId`}
                    render={({ field, fieldState }) => (
                      <DropdownField
                        ariaLabel="Pilihan opsi"
                        placeholder="Pilih opsi"
                        options={choiceOptions}
                        value={field.value}
                        onValueChange={field.onChange}
                        error={fieldState.error?.message}
                      />
                    )}
                  />
                  <Controller
                    control={form.control}
                    name={`adjustments.${index}.ingredientId`}
                    render={({ field, fieldState }) => (
                      <DropdownField
                        ariaLabel="Bahan penyesuaian"
                        placeholder="Pilih bahan"
                        options={ingredients.map((item) => ({
                          label: item.name,
                          value: item.id,
                        }))}
                        value={field.value}
                        onValueChange={field.onChange}
                        error={fieldState.error?.message}
                      />
                    )}
                  />
                  <InputField
                    aria-label="Perubahan jumlah"
                    type="number"
                    error={errors.adjustments?.[index]?.quantityDelta?.message}
                    {...form.register(`adjustments.${index}.quantityDelta`)}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Hapus penyesuaian"
                    onClick={() => adjustments.remove(index)}
                  >
                    ×
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
        <div className="flex justify-end">
          <Button type="submit" loading={saving}>
            Simpan resep
          </Button>
        </div>
      </form>
    </section>
  )
}
