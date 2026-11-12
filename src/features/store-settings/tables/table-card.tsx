import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { SurfaceCard } from '#/components/ui/card'
import { QrImage } from './qr-image'
import { TableActionsMenu } from './table-actions-menu'
import { qrLink } from './tables-fixtures'
import type { TableRecord } from './tables-fixtures'

interface TableCardProps {
  table: TableRecord
  onOpen: () => void
  onRegenerate: () => void
}

export function TableCard({ table, onOpen, onRegenerate }: TableCardProps) {
  return (
    <SurfaceCard className="gap-3 rounded-[var(--radius-xl)] p-4">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-[18px] leading-[1.3] font-semibold">
            {table.name}
          </h2>
          <p className="text-[12px] text-muted-foreground">
            {table.area} · {table.seats} seats
          </p>
        </div>
        <QrImage value={qrLink(table)} className="size-[54px] shrink-0" />
      </div>
      <Badge
        variant={table.printed ? 'success' : 'warning'}
        className="h-[26px] text-[12px]"
      >
        {table.printed ? 'Printed' : 'Not printed'}
      </Badge>
      <div className="flex items-start gap-2">
        <Button
          variant={table.printed ? 'outline' : 'primary'}
          onClick={onOpen}
          className="h-9 flex-1 px-0 text-[13px]"
        >
          {table.printed ? 'View QR' : 'Print QR'}
        </Button>
        <TableActionsMenu
          tableName={table.name}
          onViewQr={onOpen}
          onRegenerate={onRegenerate}
        />
      </div>
    </SurfaceCard>
  )
}
