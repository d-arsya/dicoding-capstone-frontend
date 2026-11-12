import { useId, useRef, useState } from 'react'
import { SurfaceCard } from '#/components/ui/card'
import { formatThousands } from '#/lib/format'
import { cn } from '#/lib/utils'
import boxIcon from '../assets/box-20.svg'
import checkboxCheckIcon from '../assets/checkbox-check-18.svg'
import chevronDownIcon from '../assets/chevron-down-16.svg'
import imageIcon from '../assets/image-28.svg'
import { productCategories } from './products-fixtures'
import type { Packaging, Product, ProductCategory } from './products-fixtures'

export type ProductDraft = Omit<Product, 'id'>

const MAX_NAME = 60
const MAX_PHOTO_BYTES = 2 * 1024 * 1024

const fieldClass =
  'h-11 w-full rounded-full border border-[var(--border-strong)] bg-card text-[13px] outline-none focus:border-primary'

function MoneyInput({
  value,
  onChange,
  id,
  label,
}: {
  value: number
  onChange: (value: number) => void
  id: string
  label?: string
}) {
  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-[18px] -translate-y-1/2 text-[13px] text-muted-foreground"
      >
        Rp
      </span>
      <input
        id={id}
        aria-label={label}
        inputMode="numeric"
        autoComplete="off"
        value={value === 0 ? '' : formatThousands(value)}
        placeholder="0"
        onChange={(event) =>
          onChange(Number(event.target.value.replace(/\D/g, '')) || 0)
        }
        className={cn(fieldClass, 'pr-[19px] pl-[47px] font-semibold')}
      />
    </div>
  )
}

interface ProductBasicsCardProps {
  draft: ProductDraft
  onChange: (patch: Partial<ProductDraft>) => void
  photoUrl: string | null
  onPhoto: (url: string | null) => void
  taxLabel: string
}

export function ProductBasicsCard({
  draft,
  onChange,
  photoUrl,
  onPhoto,
  taxLabel,
}: ProductBasicsCardProps) {
  const nameId = useId()
  const descriptionId = useId()
  const categoryId = useId()
  const priceId = useId()
  const fileRef = useRef<HTMLInputElement>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)

  function pickPhoto(file: File | undefined) {
    if (!file) return
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setPhotoError('Use a JPG or PNG image.')
      return
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('That photo is over 2 MB.')
      return
    }
    setPhotoError(null)
    onPhoto(URL.createObjectURL(file))
  }

  return (
    <SurfaceCard className="gap-5 p-5 md:p-7">
      <h2 className="text-[22px] leading-tight font-bold">Basics</h2>
      <div className="flex flex-col gap-6 md:flex-row">
        <div className="flex w-full shrink-0 flex-col gap-2 md:w-[168px]">
          <p className="text-[13px] font-semibold">Photo</p>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex size-[168px] flex-col items-center justify-center gap-2 overflow-hidden rounded-[var(--radius-xl)] border-[1.5px] border-dashed border-[var(--border-strong)] bg-background text-[13px] font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/25"
          >
            {photoUrl ? (
              <img
                src={photoUrl}
                alt="Product"
                className="size-full object-cover"
              />
            ) : (
              <>
                <img src={imageIcon} alt="" width={28} height={28} />
                Add Photo
              </>
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png"
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => pickPhoto(event.target.files?.[0])}
          />
          <p
            className={cn(
              'text-[11px]',
              photoError ? 'text-danger-foreground' : 'text-muted-foreground',
            )}
          >
            {photoError ?? 'JPG or PNG, up to 2 MB'}
          </p>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-start justify-between">
              <label htmlFor={nameId} className="text-[13px] font-semibold">
                Name
              </label>
              <span className="text-[11px] text-muted-foreground">
                {draft.name.length} / {MAX_NAME}
              </span>
            </div>
            <input
              id={nameId}
              value={draft.name}
              maxLength={MAX_NAME}
              autoComplete="off"
              onChange={(event) => onChange({ name: event.target.value })}
              className={cn(fieldClass, 'px-5')}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor={descriptionId}
              className="text-[13px] font-semibold"
            >
              Description
            </label>
            <textarea
              id={descriptionId}
              value={draft.description}
              rows={2}
              onChange={(event) =>
                onChange({ description: event.target.value })
              }
              className="w-full resize-none rounded-[var(--radius-xl)] border border-[var(--border-strong)] bg-card px-[19px] py-[13px] text-[13px] leading-normal outline-none focus:border-primary"
            />
            <p className="text-[11px] text-muted-foreground">
              Shown on the guest menu and used by the menu chatbot.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor={categoryId} className="text-[13px] font-semibold">
                Category
              </label>
              <div className="relative">
                <select
                  id={categoryId}
                  value={draft.category}
                  onChange={(event) =>
                    onChange({
                      category: event.target.value as ProductCategory,
                    })
                  }
                  className={cn(fieldClass, 'appearance-none pr-10 pl-[19px]')}
                >
                  {productCategories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <img
                  src={chevronDownIcon}
                  alt=""
                  width={16}
                  height={16}
                  className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor={priceId} className="text-[13px] font-semibold">
                Price
              </label>
              <MoneyInput
                id={priceId}
                value={draft.price}
                onChange={(price) => onChange({ price })}
              />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Before tax. {taxLabel} is added at checkout.
          </p>
        </div>
      </div>
    </SurfaceCard>
  )
}

const packagingOptions: readonly {
  key: keyof Omit<Packaging, 'takeAwayFee'>
  title: string
  note: string
}[] = [
  { key: 'dineInPlate', title: 'Dine-in plate', note: 'No fee' },
  { key: 'takeAwayBox', title: 'Take-away box', note: 'Fee below' },
  { key: 'takeAwayCup', title: 'Take-away cup', note: 'For drinks' },
]

interface ProductPackagingCardProps {
  packaging: Packaging
  onChange: (packaging: Packaging) => void
}

export function ProductPackagingCard({
  packaging,
  onChange,
}: ProductPackagingCardProps) {
  const feeId = useId()

  return (
    <SurfaceCard className="gap-3.5 px-5 py-6 md:px-7 lg:flex-1">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <img src={boxIcon} alt="" width={20} height={20} />
        <h2 className="text-[18px] leading-[1.3] font-semibold whitespace-nowrap">
          Packaging
        </h2>
        <p className="min-w-0 flex-1 basis-56 text-[12px] text-muted-foreground">
          Guests choose dine-in or take-away at checkout
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {packagingOptions.map((option) => {
          const checked = packaging[option.key]
          return (
            <label
              key={option.key}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-[var(--radius-xl)] focus-within:ring-3 focus-within:ring-ring/25',
                checked
                  ? 'border-[2.5px] border-secondary bg-secondary-soft px-[18.5px] py-[16.5px]'
                  : 'border border-border bg-card px-[18.5px] py-[16.5px]',
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={(event) =>
                  onChange({ ...packaging, [option.key]: event.target.checked })
                }
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'relative size-[18px] shrink-0 rounded-[3.5px]',
                  checked ? 'bg-primary' : 'border border-[#757575] bg-card',
                )}
              >
                {checked ? (
                  <img
                    src={checkboxCheckIcon}
                    alt=""
                    width={18}
                    height={18}
                    className="absolute inset-0"
                  />
                ) : null}
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-[15px] font-semibold">
                  {option.title}
                </span>
                <span
                  className={cn(
                    'text-[12px]',
                    !checked && 'text-muted-foreground',
                  )}
                >
                  {option.note}
                </span>
              </span>
            </label>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label
          htmlFor={feeId}
          className="text-[13px] font-semibold whitespace-nowrap"
        >
          Take-away fee per item
        </label>
        <div className="w-[180px]">
          <MoneyInput
            id={feeId}
            value={packaging.takeAwayFee}
            onChange={(takeAwayFee) => onChange({ ...packaging, takeAwayFee })}
          />
        </div>
        <p className="min-w-0 flex-1 basis-48 text-[12px] text-muted-foreground">
          Added to take-away orders only. Leave 0 for no fee.
        </p>
      </div>
    </SurfaceCard>
  )
}
