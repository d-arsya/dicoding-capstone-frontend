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

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={`Deactivate ${tenant.name}?`}
      description={`${tenant.code} · ${tenant.city} · ${tenant.usersCount} staff accounts`}
      className="max-w-md p-0 overflow-hidden"
    >
      <div className="flex flex-col">
        {/* Header */}
        <div className="flex items-start gap-3.5 border-b border-border p-5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger">
            <CirclePause className="size-5" />
          </div>
          <div>
            <h2 className="text-[18px] font-bold tracking-tight text-foreground">
              Deactivate {tenant.name}?
            </h2>
            <p className="text-[12px] text-muted-foreground">
              {tenant.code} · {tenant.city} · {tenant.usersCount} staff accounts
            </p>
          </div>
        </div>

        {/* Effects list (Pencil KKE7i) */}
        <div className="p-5 flex flex-col gap-3">
          <div className="flex flex-col gap-3 rounded-[var(--radius-xl)] bg-[var(--surface-muted)] p-4 text-[13px]">
            <div className="flex items-center gap-3">
              <LogOut className="size-4.5 text-danger shrink-0" />
              <span className="font-medium text-foreground">
                All {tenant.usersCount} staff are signed out and can't sign in
              </span>
            </div>
            <div className="flex items-center gap-3">
              <QrCode className="size-4.5 text-danger shrink-0" />
              <span className="font-medium text-foreground">
                Table QR menus and new orders are blocked
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Database className="size-4.5 text-success shrink-0" />
              <span className="font-medium text-foreground">
                All data is kept — you can reactivate anytime
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 border-t border-border bg-muted/20 px-5 py-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="gap-2"
          >
            <X className="size-4" />
            <span>Cancel</span>
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDeactivate}
            className="gap-2"
          >
            <CirclePause className="size-4" />
            <span>Deactivate tenant</span>
          </Button>
        </div>
      </div>
    </Modal>
  )
}

