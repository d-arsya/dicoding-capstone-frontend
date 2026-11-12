import { CirclePlay, Database, LogIn, QrCode, X } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Modal } from '#/components/ui/modal'
import type { Tenant } from '../tenants-fixtures'

interface ReactivateTenantModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tenant: Tenant | null
  onConfirm?: (tenant: Tenant) => void
}

export function ReactivateTenantModal({
  open,
  onOpenChange,
  tenant,
  onConfirm,
}: ReactivateTenantModalProps) {
  if (!tenant) return null

  const handleReactivate = () => {
    onConfirm?.(tenant)
    onOpenChange(false)
  }

  const inactiveDate = tenant.deactivatedAt ?? tenant.createdAt

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={`Reactivate ${tenant.name}?`}
      description={`${tenant.code} · inactive since ${inactiveDate}`}
      icon={<CirclePlay className="size-[22px]" />}
      iconContainerClassName="bg-success-soft text-success"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-[140px] gap-2"
          >
            <span>Cancel</span>
            <X className="size-4" />
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handleReactivate}
            className="flex-1 gap-2"
          >
            <span>Reactivate tenant</span>
            <CirclePlay className="size-4.5" />
          </Button>
        </>
      }
    >
      {/* Effects list (Pencil P10 / nQBhx) */}
      <div className="flex flex-col gap-3 rounded-2xl bg-muted p-4 text-[13px]">
        <div className="flex items-center gap-3">
          <LogIn className="size-4 text-success shrink-0" />
          <span className="text-foreground">
            Staff can sign in again with their existing accounts
          </span>
        </div>
        <div className="flex items-center gap-3">
          <QrCode className="size-4 text-success shrink-0" />
          <span className="text-foreground">
            Table QR menus accept new orders right away
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Database className="size-4 text-muted-foreground shrink-0" />
          <span className="text-foreground">
            Data from before deactivation is unchanged
          </span>
        </div>
      </div>
    </Modal>
  )
}
