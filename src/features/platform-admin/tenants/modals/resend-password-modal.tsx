import { useState } from 'react'
import { Info, Mail, Send, X } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Modal } from '#/components/ui/modal'
import { cn } from '#/lib/utils'
import type { Tenant } from '../tenants-fixtures'

interface ResendPasswordModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tenant: Tenant | null
  onSuccess?: (targetEmail: string) => void
}

export function ResendPasswordModal({
  open,
  onOpenChange,
  tenant,
  onSuccess,
}: ResendPasswordModalProps) {
  const [selectedOption, setSelectedOption] = useState<'current' | 'custom'>(
    'current',
  )
  const [customEmail, setCustomEmail] = useState('')

  if (!tenant) return null

  const targetEmail =
    selectedOption === 'current'
      ? tenant.ownerEmail
      : customEmail.trim() || tenant.ownerEmail

  const handleConfirm = () => {
    onSuccess?.(targetEmail)
    onOpenChange(false)
  }

  const statusLabel =
    tenant.status === 'Pending setup'
      ? 'Pending setup'
      : tenant.status === 'Active'
        ? 'Active'
        : 'Inactive'

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Resend password link?"
      description={`${tenant.name} · owner ${tenant.ownerName} · ${statusLabel}`}
      icon={<Send className="size-[22px]" />}
      iconContainerClassName="bg-info-soft text-info"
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
            onClick={handleConfirm}
            className="flex-1 gap-2"
          >
            <span>Send new link</span>
            <Send className="size-4" />
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Option 1: Send to current email (Pencil V9KJmQ/sFaS2) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setSelectedOption('current')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              setSelectedOption('current')
            }
          }}
          className={cn(
            'flex cursor-pointer flex-col rounded-2xl p-4 transition-all outline-none',
            selectedOption === 'current'
              ? 'border-[1.5px] border-primary bg-primary-soft/50 shadow-xs'
              : 'border border-border bg-card hover:bg-muted/40',
          )}
        >
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'size-[18px] rounded-full border shrink-0 transition-all',
                selectedOption === 'current'
                  ? 'border-[5px] border-primary bg-card'
                  : 'border-[1.5px] border-[var(--border-strong)] bg-card',
              )}
            />
            <div className="flex flex-col">
              <span className="text-[13px] font-semibold text-foreground">
                Send to {tenant.ownerEmail}
              </span>
              <span className="text-[12px] text-muted-foreground">
                Same owner email as before
              </span>
            </div>
          </div>
        </div>

        {/* Option 2: Send to different email (Pencil V9KJmQ/ezd8D) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => setSelectedOption('custom')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              setSelectedOption('custom')
            }
          }}
          className={cn(
            'flex cursor-pointer flex-col gap-3 rounded-2xl p-4 transition-all outline-none',
            selectedOption === 'custom'
              ? 'border-[1.5px] border-primary bg-primary-soft/50 shadow-xs'
              : 'border border-border bg-card hover:bg-muted/40',
          )}
        >
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'size-[18px] rounded-full border shrink-0 transition-all',
                selectedOption === 'custom'
                  ? 'border-[5px] border-primary bg-card'
                  : 'border-[1.5px] border-[var(--border-strong)] bg-card',
              )}
            />
            <div className="flex flex-col">
              <span className="text-[13px] font-semibold text-foreground">
                Send to a different email
              </span>
              <span className="text-[12px] text-muted-foreground">
                Fixes a typo — updates the owner's sign-in email
              </span>
            </div>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className={cn(
              'flex h-11 items-center rounded-full border border-border bg-card px-3.5 text-[13px] transition-opacity',
              selectedOption === 'custom'
                ? 'opacity-100 ring-1 ring-primary/20'
                : 'opacity-50 pointer-events-none',
            )}
          >
            <Mail className="size-4 text-muted-foreground mr-2 shrink-0" />
            <input
              type="email"
              value={customEmail}
              onChange={(e) => setCustomEmail(e.target.value)}
              disabled={selectedOption !== 'custom'}
              placeholder="new-owner@email.com"
              className="w-full bg-transparent font-normal text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>

        {/* Info callout (Pencil V9KJmQ/uw4Ad) */}
        <div className="flex items-center gap-3 rounded-2xl bg-muted py-3 px-4 text-[12px] text-foreground">
          <Info className="size-4 text-muted-foreground shrink-0" />
          <span>
            The previous link (sent 9 Nov, 10:24) stops working. The new link is
            valid for 72 hours.
          </span>
        </div>
      </div>
    </Modal>
  )
}
