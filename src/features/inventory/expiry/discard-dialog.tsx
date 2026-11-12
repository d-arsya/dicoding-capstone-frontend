import { useState } from 'react'
import { ActionDialog } from '#/components/ui/action-dialog'
import { Button } from '#/components/ui/button'
import { formatRupiah } from '#/lib/format'
import trashIcon from '../assets/trash-24.svg'
import { daysUntil, formatDate, formatNumber } from '../inventory-model'
import type { Batch, Ingredient } from '../inventory-model'
import { parseQuantity } from '../purchases/purchase-lines'

interface DiscardDialogProps {
  target: { batch: Batch; ingredient: Ingredient } | null
  onClose: () => void
  onConfirm: (batchId: string, amount: number, note: string) => void
}

function DiscardForm({
  batch,
  ingredient,
  onClose,
  onConfirm,
}: {
  batch: Batch
  ingredient: Ingredient
  onClose: () => void
  onConfirm: DiscardDialogProps['onConfirm']
}) {
  const expired = daysUntil(batch.expDate) < 0
  const [amount, setAmount] = useState(formatNumber(batch.remaining))
  const [note, setNote] = useState('')
  const parsed = parseQuantity(amount)
  const error =
    parsed === null
      ? 'Enter how much you are discarding.'
      : parsed > batch.remaining
        ? `Only ${formatNumber(batch.remaining)} ${ingredient.unit} is left in this batch.`
        : null
  const loss = Math.round((parsed ?? 0) * batch.costPerUnit)

  return (
    <ActionDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      title={
        expired
          ? `Discard expired ${ingredient.name.toLowerCase()}?`
          : `Discard ${ingredient.name.toLowerCase()} early?`
      }
      description="This removes the batch from stock and logs the loss in Stock Opname."
      icon={<img src={trashIcon} alt="" width={24} height={24} />}
      iconTileClassName="bg-danger-soft"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={error !== null}
            onClick={() => {
              if (parsed !== null && error === null) {
                onConfirm(batch.id, parsed, note.trim())
              }
            }}
          >
            Discard &amp; Log Loss
          </Button>
        </>
      }
    >
      <dl className="flex flex-col gap-2.5 rounded-[var(--radius-xl)] bg-background p-4 text-[13px]">
        <div className="flex gap-3">
          <dt className="flex-1 text-muted-foreground">Batch</dt>
          <dd className="flex-1 font-semibold">
            {batch.id} · EXP {formatDate(batch.expDate)}
          </dd>
        </div>
        <div className="flex gap-3">
          <dt className="flex-1 text-muted-foreground">Reason</dt>
          <dd className="flex-1 font-semibold">
            {expired ? 'Expired' : 'Discarded early'}{' '}
            <span className="font-normal text-muted-foreground">
              · set automatically
            </span>
          </dd>
        </div>
        <div className="flex gap-3">
          <dt className="flex-1 text-muted-foreground">Loss value</dt>
          <dd className="flex-1 font-semibold">{formatRupiah(loss)}</dd>
        </div>
      </dl>

      <div className="flex flex-col gap-2">
        <label htmlFor="discard-amount" className="text-[13px] font-semibold">
          Amount discarded
        </label>
        <div className="flex items-center gap-2.5">
          <input
            id="discard-amount"
            inputMode="decimal"
            value={amount}
            aria-invalid={error !== null}
            onChange={(event) => setAmount(event.target.value)}
            className="h-11 w-[140px] rounded-full border border-[var(--border-strong)] bg-card px-5 text-[15px] font-semibold outline-none focus:border-primary aria-invalid:border-destructive"
          />
          <p className="text-[13px]">
            {ingredient.unit} of {formatNumber(batch.remaining)}{' '}
            {ingredient.unit} left
          </p>
        </div>
        {error ? (
          <p role="alert" className="text-[12px] text-danger-foreground">
            {error}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="discard-note" className="text-[13px] font-semibold">
          Note{' '}
          <span className="font-normal text-muted-foreground">· optional</span>
        </label>
        <input
          id="discard-note"
          value={note}
          placeholder="Found at back of chiller during EXP check"
          onChange={(event) => setNote(event.target.value)}
          className="h-11 w-full rounded-full border border-[var(--border-strong)] bg-card px-5 text-[13px] outline-none placeholder:text-[var(--text-disabled)] focus:border-primary"
        />
      </div>
    </ActionDialog>
  )
}

/** Confirmation dialog for discarding a batch; state resets per batch. */
export function DiscardDialog({
  target,
  onClose,
  onConfirm,
}: DiscardDialogProps) {
  if (!target) return null
  return (
    <DiscardForm
      key={target.batch.id}
      batch={target.batch}
      ingredient={target.ingredient}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  )
}
