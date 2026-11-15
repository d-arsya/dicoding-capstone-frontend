import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { FloatingToast } from '#/components/ui/floating-toast'
import { cn } from '#/lib/utils'
import checkDarkIcon from '../assets/check-dark-18.svg'
import copyIcon from '../assets/copy-18.svg'
import downloadIcon from '../assets/download-20.svg'
import printLightIcon from '../assets/print-20-light.svg'
import regenerateIcon from '../assets/regenerate-18.svg'
import warningIcon from '../assets/warning-20.svg'
import { SettingsPageHeader } from '../components/settings-page-header'
import { RegenerateDialog } from './regenerate-dialog'
import { TentCard } from './tent-card'
import { qrLink } from './tables-fixtures'
import type { TableRecord } from './tables-fixtures'
import { useTablesStore } from './tables-store'

interface TableDetailPageProps {
  tableId: string
  /** Opens the regenerate dialog on arrival (from the list's menu). */
  regenerate?: boolean
}

interface ToastState {
  title: string
  description?: string
}

function DetailRows({
  rows,
}: {
  rows: readonly (readonly [string, string])[]
}) {
  return (
    <dl className="flex flex-col gap-2.5 text-[13px]">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-2 gap-3">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function detailRows(table: TableRecord, fresh: boolean) {
  if (fresh) {
    return [
      ['Area · Seats', `${table.area} · ${table.seats}`],
      ['QR created', table.qrCreated],
      ['Reason', table.regeneration?.reason ?? '—'],
    ] as const
  }
  const rows: (readonly [string, string])[] = [
    ['Area', table.area],
    ['Seats', String(table.seats)],
    ['QR created', table.qrCreated],
    ['Last printed', table.lastPrinted ?? 'Never'],
  ]
  if (table.regeneration) rows.push(['Reason', table.regeneration.reason])
  return rows
}

function PrintNotice({
  tableName,
  onMarkPrinted,
}: {
  tableName: string
  onMarkPrinted: () => void
}) {
  const steps = [
    'Print the new card',
    `Remove the old card from ${tableName}`,
    'Place the new card and mark it as printed',
  ]
  return (
    <section className="flex flex-col gap-3.5 rounded-[var(--radius-3xl)] bg-secondary-soft p-6">
      <div className="flex items-center gap-2.5">
        <img src={warningIcon} alt="" width={20} height={20} />
        <h2 className="min-w-0 flex-1 text-[18px] leading-[1.3] font-semibold">
          Print the new card for {tableName}
        </h2>
      </div>
      <p className="text-[13px] leading-normal">
        Guests at {tableName} can’t order by QR until the new card is on the
        table.
      </p>
      <ol className="flex flex-col gap-2">
        {steps.map((step, index) => (
          <li key={step} className="flex items-center gap-2.5 text-[13px]">
            <span
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold',
                index === 0 ? 'bg-primary text-primary-foreground' : 'bg-card',
              )}
            >
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
      <Button
        variant="outline"
        onClick={onMarkPrinted}
        className="h-11 w-full gap-2 text-[13px]"
      >
        <img src={checkDarkIcon} alt="" width={18} height={18} />
        Mark as Printed
      </Button>
    </section>
  )
}

function QrLinkCard({
  table,
  onCopy,
}: {
  table: TableRecord
  onCopy: () => void
}) {
  const link = qrLink(table)
  return (
    <SurfaceCard className="gap-3 p-6">
      <h2 className="text-[18px] leading-[1.3] font-semibold">QR link</h2>
      <div className="flex items-start gap-2">
        <div className="flex h-11 min-w-0 flex-1 items-center rounded-full border border-border bg-background px-[17px]">
          <p className="min-w-0 flex-1 truncate text-[12px]" title={link}>
            {link}
          </p>
        </div>
        <button
          type="button"
          aria-label="Copy link"
          onClick={onCopy}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
        >
          <img src={copyIcon} alt="" width={18} height={18} />
        </button>
      </div>
      <p className="text-[12px] leading-[1.45] text-muted-foreground">
        {table.regeneration && !table.printed ? (
          <>
            Old code <del>{table.regeneration.oldCode}</del> was turned off at{' '}
            {table.regeneration.turnedOffAt}.
          </>
        ) : (
          `Opens the menu with ${table.name} locked in. The code part is unique to this table.`
        )}
      </p>
    </SurfaceCard>
  )
}

export function TableDetailPage({ tableId, regenerate }: TableDetailPageProps) {
  const table = useTablesStore((state) =>
    state.tables.find((record) => record.id === tableId),
  )
  const markPrinted = useTablesStore((state) => state.markPrinted)
  const regenerateQr = useTablesStore((state) => state.regenerate)
  const navigate = useNavigate()
  const [regenerateOpen, setRegenerateOpen] = useState(regenerate === true)
  const [toast, setToast] = useState<ToastState | null>(null)

  if (!table) {
    return (
      <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
        <SettingsPageHeader
          crumbs={[
            { label: 'Settings' },
            { label: 'Tables', to: '/settings/tables' },
          ]}
          title="Table not found"
        />
        <p className="text-[13px] text-muted-foreground">
          This table doesn’t exist.{' '}
          <Link
            to="/settings/tables"
            search={{ page: 1, search: '' }}
            className="font-semibold underline"
          >
            Back to tables
          </Link>
        </p>
      </div>
    )
  }

  const tableName = table.name
  const link = qrLink(table)
  const fresh = table.regeneration !== null && !table.printed
  const status: { label: string; tone: 'success' | 'warning' } = table.printed
    ? { label: 'Printed', tone: 'success' }
    : {
        label: fresh ? 'New QR · not printed' : 'Not printed',
        tone: 'warning',
      }

  function confirmRegenerate(reason: string) {
    regenerateQr(tableId, reason)
    setRegenerateOpen(false)
    setToast({
      title: `New QR created for ${tableName}`,
      description: 'The old QR no longer works.',
    })
    void navigate({
      to: '/settings/tables/$tableId',
      params: { tableId },
      search: {},
      replace: true,
    })
  }

  function copyLink() {
    try {
      void navigator.clipboard.writeText(link).catch(() => undefined)
    } catch {
      // Clipboard is unavailable outside secure contexts; the toast still shows.
    }
    setToast({ title: 'Link copied' })
  }

  const actions: ReactNode = (
    <>
      <Button variant="outline" className="gap-2 pl-[21px]">
        <img src={downloadIcon} alt="" width={20} height={20} />
        Download PNG
      </Button>
      <Button className="gap-2 pl-5">
        <img src={printLightIcon} alt="" width={20} height={20} />
        {fresh ? 'Print New Card' : 'Print Card'}
      </Button>
    </>
  )

  return (
    <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
      <SettingsPageHeader
        crumbs={[
          { label: 'Settings' },
          { label: 'Tables', to: '/settings/tables' },
          { label: table.name },
        ]}
        title={table.name}
        titleAdornment={
          <Badge variant={status.tone} className="h-[26px] text-[12px]">
            {status.label}
          </Badge>
        }
        actions={actions}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-stretch">
        <SurfaceCard className="gap-4 p-5 md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 className="text-[18px] leading-[1.3] font-semibold">
              Print preview
            </h2>
            <p className="text-[12px] text-muted-foreground">
              Table tent card · 10 × 15 cm
            </p>
          </div>
          <div className="flex flex-1 items-center justify-center rounded-[var(--radius-xl)] bg-muted p-4 md:p-6">
            <TentCard table={table} />
          </div>
        </SurfaceCard>

        <div className="flex flex-col gap-5">
          {fresh ? (
            <PrintNotice
              tableName={table.name}
              onMarkPrinted={() => markPrinted(tableId)}
            />
          ) : null}

          <SurfaceCard className="gap-3.5 p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-[18px] leading-[1.3] font-semibold whitespace-nowrap">
                Table details
              </h2>
              {fresh ? null : (
                <Button variant="outline" className="h-9 px-[17px] text-[13px]">
                  Edit Table
                </Button>
              )}
            </div>
            <DetailRows rows={detailRows(table, fresh)} />
          </SurfaceCard>

          <QrLinkCard table={table} onCopy={copyLink} />

          {fresh ? null : (
            <SurfaceCard className="gap-3 p-6 lg:flex-1">
              <h2 className="text-[18px] leading-[1.3] font-semibold">
                QR leaked or misused?
              </h2>
              <p className="text-[13px] leading-normal text-muted-foreground">
                Make a new QR for this table. The current one stops working
                right away, so you’ll need to print and replace the card.
              </p>
              <Button
                variant="outline"
                onClick={() => setRegenerateOpen(true)}
                className="h-11 w-fit gap-2 pr-[21px] pl-[17px] text-[13px] text-danger-foreground"
              >
                <img src={regenerateIcon} alt="" width={18} height={18} />
                Regenerate QR
              </Button>
            </SurfaceCard>
          )}
        </div>
      </div>

      <RegenerateDialog
        open={regenerateOpen}
        onOpenChange={setRegenerateOpen}
        tableName={table.name}
        onConfirm={confirmRegenerate}
      />
      <FloatingToast
        open={toast !== null}
        title={toast?.title ?? ''}
        description={toast?.description}
        onDismiss={() => setToast(null)}
      />
    </div>
  )
}
