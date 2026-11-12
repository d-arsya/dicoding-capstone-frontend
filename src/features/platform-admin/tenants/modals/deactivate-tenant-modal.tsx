import { CirclePause, Database, LogOut, QrCode, X } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Modal } from '#/components/ui/modal'
import type { Tenant } from '../tenants-fixtures'

interface DeactivateTenantModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tenant: Tenant | null
  onConfirm?: (tenant: Tenant) => void
}

export function DeactivateTenantModal({
  open,
  onOpenChange,
  tenant,
  onConfirm,
}: DeactivateTenantModalProps) {
  if (!tenant) return null

  const handleDeactivate = () => {
    onConfirm?.(tenant)
    onOpenChange(false)
  }

  const staffCount = tenant.usersCount

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={`Deactivate ${tenant.name}?`}
      description={`${tenant.code} · ${tenant.city} · ${staffCount} staff accounts`}
      icon={<CirclePause className="size-[22px]" />}
      iconContainerClassName="bg-danger-soft text-danger"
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
            variant="destructive"
            onClick={handleDeactivate}
            className="flex-1 gap-2"
          >
            <span>Deactivate tenant</span>
            <CirclePause className="size-4.5" />
          </Button>
        </>
      }
    >
      {/* Effects list (Pencil P08 / KKE7i) */}
      <div className="flex flex-col gap-3 rounded-2xl bg-muted p-4 text-[13px]">
        <div className="flex items-center gap-3">
          <LogOut className="size-4 text-danger shrink-0" />
          <span className="text-foreground">
            All {staffCount} staff are signed out and can't sign in
          </span>
        </div>
        <div className="flex items-center gap-3">
          <QrCode className="size-4 text-danger shrink-0" />
          <span className="text-foreground">
            Table QR menus and new orders are blocked
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Database className="size-4 text-success shrink-0" />
          <span className="text-foreground">
            All data is kept — you can reactivate anytime
          </span>
        </div>
      </div>
    </Modal>
  )
}
