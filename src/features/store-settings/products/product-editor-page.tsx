import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { PillTabs } from '#/components/ui/tabs'
import { SettingsPageHeader } from '../components/settings-page-header'
import { ProductBasicsCard, ProductPackagingCard } from './product-basics-card'
import type { ProductDraft } from './product-basics-card'
import { ProductOptionsEditor } from './product-options-editor'
import {
  AffectsRecipeNote,
  AvailabilityCard,
  GuestPreviewCard,
  MenuPreviewCard,
} from './product-previews'
import { emptyProduct } from './products-fixtures'
import type { Product } from './products-fixtures'
import { useProductsStore } from './products-store'

type EditorTab = 'details' | 'options'

/** Shown in the price helper; the live rate comes from Store & tax. */
const TAX_LABEL = 'PB1 11%'

function toDraft(product: Product): ProductDraft {
  const { id: _id, ...draft } = product
  return draft
}

interface ProductEditorProps {
  product: Product
  isNew: boolean
}

function ProductEditor({ product, isNew }: ProductEditorProps) {
  const addProduct = useProductsStore((state) => state.addProduct)
  const updateProduct = useProductsStore((state) => state.updateProduct)
  const navigate = useNavigate()

  const [baseline] = useState<ProductDraft>(() => toDraft(product))
  const [draft, setDraft] = useState<ProductDraft>(baseline)
  const [tab, setTab] = useState<EditorTab>('details')
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [selection, setSelection] = useState<string[]>(product.previewSelection)

  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline)
  const valid = draft.name.trim() !== '' && draft.price > 0
  const validIds = new Set(
    draft.options.flatMap((group) => group.choices.map((choice) => choice.id)),
  )
  const activeSelection = selection.filter((id) => validIds.has(id))

  function patch(change: Partial<ProductDraft>) {
    setDraft((current) => ({ ...current, ...change }))
  }

  function save() {
    if (!valid) return
    const cleaned: ProductDraft = {
      ...draft,
      name: draft.name.trim(),
      options: draft.options.map((group) => ({
        ...group,
        choices: group.choices.filter((choice) => choice.name.trim() !== ''),
      })),
    }
    if (isNew) addProduct(cleaned)
    else updateProduct(product.id, cleaned)
    void navigate({ to: '/settings/products' })
  }

  const title = isNew ? 'New product' : draft.name || product.name

  const actions = isNew ? (
    <>
      <Button
        variant="outline"
        onClick={() => void navigate({ to: '/settings/products' })}
      >
        Cancel
      </Button>
      <Button disabled={!valid} onClick={save}>
        Save Product
      </Button>
    </>
  ) : (
    <>
      {dirty ? (
        <span className="flex items-center gap-2 text-[12px] font-medium whitespace-nowrap text-warning-foreground">
          <span aria-hidden="true" className="size-2 rounded-full bg-warning" />
          Unsaved changes
        </span>
      ) : null}
      <Button
        variant="outline"
        disabled={!dirty}
        onClick={() => setDraft(baseline)}
        className="disabled:bg-card"
      >
        Discard
      </Button>
      <Button disabled={!dirty || !valid} onClick={save}>
        Save Changes
      </Button>
    </>
  )

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <SettingsPageHeader
        crumbs={[
          { label: 'Settings' },
          { label: 'Products', to: '/settings/products' },
          { label: title },
        ]}
        title={title}
        center={
          <PillTabs
            aria-label="Product sections"
            value={tab}
            onValueChange={(next) => setTab(next as EditorTab)}
            items={[
              { value: 'details', label: 'Details' },
              { value: 'options', label: `Options · ${draft.options.length}` },
            ]}
          />
        }
        actions={actions}
      />

      <div className="grid items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-stretch">
        <div className="flex min-w-0 flex-col gap-5">
          {tab === 'details' ? (
            <>
              <ProductBasicsCard
                draft={draft}
                onChange={patch}
                photoUrl={photoUrl}
                onPhoto={setPhotoUrl}
                taxLabel={TAX_LABEL}
              />
              <ProductPackagingCard
                packaging={draft.packaging}
                onChange={(packaging) => patch({ packaging })}
              />
            </>
          ) : (
            <ProductOptionsEditor
              groups={draft.options}
              onChange={(options) => patch({ options })}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          {tab === 'details' ? (
            <>
              <MenuPreviewCard draft={draft} photoUrl={photoUrl} />
              <AvailabilityCard
                draft={draft}
                onMenu={draft.onMenu}
                onOnMenuChange={(onMenu) => patch({ onMenu })}
              />
            </>
          ) : (
            <>
              <GuestPreviewCard
                draft={draft}
                selection={activeSelection}
                onSelectionChange={setSelection}
              />
              <AffectsRecipeNote />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export function ProductEditorPage({ productId }: { productId: string }) {
  const isNew = productId === 'new'
  const existing = useProductsStore((state) =>
    state.products.find((entry) => entry.id === productId),
  )

  if (!isNew && !existing) {
    return (
      <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
        <SettingsPageHeader
          crumbs={[
            { label: 'Settings' },
            { label: 'Products', to: '/settings/products' },
          ]}
          title="Product not found"
        />
        <p className="text-[13px] text-muted-foreground">
          This product doesn’t exist.{' '}
          <Link to="/settings/products" className="font-semibold underline">
            Back to products
          </Link>
        </p>
      </div>
    )
  }

  return (
    <ProductEditor
      key={productId}
      product={existing ?? emptyProduct()}
      isNew={isNew}
    />
  )
}
