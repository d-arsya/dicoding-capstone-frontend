import { useState } from 'react'
import { FloatingToast } from '#/components/ui/floating-toast'
import lockIcon from '../assets/lock-14.svg'
import { SettingsPageHeader } from '../components/settings-page-header'
import { TaxConfirmDialog } from './tax-confirm-dialog'
import { TaxFormCard } from './tax-form-card'
import { initialTax, prototypeNow, taxHistoryFixture } from './tax-fixtures'
import type { TaxHistoryRow, TaxType } from './tax-fixtures'
import { TaxHistoryCard } from './tax-history-card'
import { formatRate, parseRate } from './tax-rate'
import { RateUsageCard, ReceiptPreviewCard } from './tax-side-cards'

interface SavedTax {
  type: TaxType
  rate: number
}

export function TaxPage() {
  const [saved, setSaved] = useState<SavedTax>({
    type: initialTax.type,
    rate: initialTax.rate,
  })
  const [type, setType] = useState<TaxType>(saved.type)
  const [rateText, setRateText] = useState(formatRate(saved.rate))
  const [history, setHistory] =
    useState<readonly TaxHistoryRow[]>(taxHistoryFixture)
  const [lastChanged, setLastChanged] = useState(initialTax.lastChanged)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [toastOpen, setToastOpen] = useState(false)

  const rate = parseRate(rateText)
  const dirty = type !== saved.type || rate === null || rate !== saved.rate
  const canSave = dirty && rate !== null

  const currentLabel = `${saved.type} ${formatRate(saved.rate)}%`
  const nextRate = rate === null ? '' : `${formatRate(rate)}%`
  const nextLabel = `${type} ${nextRate}`

  function discard() {
    setType(saved.type)
    setRateText(formatRate(saved.rate))
  }

  function confirm() {
    if (rate === null) return
    const row: TaxHistoryRow = {
      id: `change-${history.length + 1}`,
      dateTime: prototypeNow.historyStamp,
      change: `${currentLabel} → ${nextLabel}`,
      by: prototypeNow.actor,
      role: prototypeNow.actorRole,
      isNew: true,
    }
    setHistory((rows) => [row, ...rows.map((r) => ({ ...r, isNew: false }))])
    setSaved({ type, rate })
    setRateText(formatRate(rate))
    setLastChanged(`today, ${prototypeNow.time} by ${prototypeNow.actor}`)
    setConfirmOpen(false)
    setToastOpen(true)
  }

  return (
    <div className="flex flex-1 flex-col gap-5 px-4 pt-2 pb-5 md:px-5">
      <SettingsPageHeader
        crumbs={[{ label: 'Settings' }, { label: 'Store & tax' }]}
        title="Store & tax"
        actions={
          <span className="flex h-8 items-center gap-2 rounded-full bg-[var(--primary-soft)] px-3.5 text-[12px] font-semibold whitespace-nowrap">
            <img src={lockIcon} alt="" width={14} height={14} />
            Owner & Admin only
          </span>
        }
      />

      <div className="grid items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_420px] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-1 lg:row-start-1">
          <TaxFormCard
            activeLabel={`Active · ${currentLabel}`}
            type={type}
            onTypeChange={setType}
            rateText={rateText}
            onRateTextChange={setRateText}
            rateInvalid={dirty && rate === null}
            dirty={dirty}
            canSave={canSave}
            lastChangedLabel={lastChanged}
            onDiscard={discard}
            onSave={() => setConfirmOpen(true)}
          />
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:grid-cols-1">
          <ReceiptPreviewCard type={type} rate={rate} />
          <RateUsageCard />
        </div>
        <div className="lg:col-start-1 lg:row-start-2 lg:self-stretch [&>*]:h-full">
          <TaxHistoryCard rows={history} />
        </div>
      </div>

      <TaxConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        currentLabel={currentLabel}
        currentRate={`${formatRate(saved.rate)}%`}
        nextLabel={nextLabel}
        nextRate={nextRate}
        onConfirm={confirm}
      />
      <FloatingToast
        open={toastOpen}
        title="Tax rate saved"
        description={`New orders use ${currentLabel} from ${prototypeNow.time}.`}
        onDismiss={() => setToastOpen(false)}
      />
    </div>
  )
}
