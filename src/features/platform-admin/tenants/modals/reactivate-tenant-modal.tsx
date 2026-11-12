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

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={`Reactivate ${tenant.name}?`}
      description={`${tenant.code} · inactive since ${tenant.createdAt}`}
      className="max-w-md p-0 overflow-hidden"
    >
      <div className="flex flex-col">
        {/* Header */}
        <div className="flex items-start gap-3.5 border-b border-border p-5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-success-soft text-success">
            <CirclePlay className="size-5" />
          </div>
          <div>
            <h2 className="text-[18px] font-bold tracking-tight text-foreground">
              Reactivate {tenant.name}?
            </h2>
            <p className="text-[12px] text-muted-foreground">
              {tenant.code} · inactive since {tenant.createdAt}
            </p>
          </div>
        </div>

        {/* Effects list (Pencil nQBhx) */}
        <div className="p-5 flex flex-col gap-3">
          <div className="flex flex-col gap-3 rounded-[var(--radius-xl)] bg-[var(--surface-muted)] p-4 text-[13px]">
            <div className="flex items-center gap-3">
              <LogIn className="size-4.5 text-success shrink-0" />
              <span className="font-medium text-foreground">
                Staff can sign in again with their existing accounts
              </span>
            </div>
            <div className="flex items-center gap-3">
              <QrCode className="size-4.5 text-success shrink-0" />
              <span className="font-medium text-foreground">
                Table QR menus accept new orders right away
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Database className="size-4.5 text-muted-foreground shrink-0" />
              <span className="font-medium text-foreground">
                Data from before deactivation is unchanged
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
            variant="primary"
            onClick={handleReactivate}
            className="gap-2"
          >
            <CirclePlay className="size-4" />
            <span>Reactivate tenant</span>
          </Button>
        </div>
      </div>
    </Modal>
  )
}

