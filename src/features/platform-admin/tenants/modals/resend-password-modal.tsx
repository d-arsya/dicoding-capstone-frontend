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
      : customEmail || tenant.ownerEmail

  const handleConfirm = () => {
    onSuccess?.(targetEmail)
    onOpenChange(false)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Resend password link?"
      description={`${tenant.name} · owner ${tenant.ownerName} · ${tenant.status}`}
      className="max-w-md p-0 overflow-hidden"
    >
      <div className="flex flex-col">
        {/* Custom Header with Info Icon (Pencil iKHmA) */}
        <div className="flex items-start gap-3.5 border-b border-border p-5">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-info-soft text-info">
            <Send className="size-5" />
          </div>
          <div>
            <h2 className="text-[18px] font-bold tracking-tight text-foreground">
              Resend password link?
            </h2>
            <p className="text-[12px] text-muted-foreground">
              {tenant.name} · owner {tenant.ownerName} · {tenant.status}
            </p>
          </div>
        </div>

        {/* Options Body */}
        <div className="flex flex-col gap-3.5 p-5">
          {/* Option 1: Current email */}
          <div
            onClick={() => setSelectedOption('current')}
            className={cn(
              'flex cursor-pointer flex-col gap-1 rounded-[var(--radius-xl)] border p-3.5 transition-all',
              selectedOption === 'current'
                ? 'border-primary bg-primary-soft/50 ring-1 ring-primary'
                : 'border-border bg-card hover:bg-muted/40',
            )}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  'flex size-4.5 items-center justify-center rounded-full border',
                  selectedOption === 'current'
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-muted-foreground',
                )}
              >
                {selectedOption === 'current' && (
                  <div className="size-1.5 rounded-full bg-white" />
                )}
              </div>
              <span className="text-[13px] font-bold text-foreground">
                Send to {tenant.ownerEmail}
              </span>
            </div>
            <p className="ml-7 text-[11px] text-muted-foreground">
              Original owner address registered on setup
            </p>
          </div>

          {/* Option 2: Different email */}
          <div
            onClick={() => setSelectedOption('custom')}
            className={cn(
              'flex cursor-pointer flex-col gap-2.5 rounded-[var(--radius-xl)] border p-3.5 transition-all',
              selectedOption === 'custom'
                ? 'border-primary bg-primary-soft/50 ring-1 ring-primary'
                : 'border-border bg-card hover:bg-muted/40',
            )}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  'flex size-4.5 items-center justify-center rounded-full border',
                  selectedOption === 'custom'
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-muted-foreground',
                )}
              >
                {selectedOption === 'custom' && (
                  <div className="size-1.5 rounded-full bg-white" />
                )}
              </div>
              <span className="text-[13px] font-bold text-foreground">
                Send to a different email
              </span>
            </div>

            {selectedOption === 'custom' && (
              <div className="ml-7 mt-1">
                <div className="flex h-10 items-center rounded-full border border-border bg-card px-3 text-[13px]">
                  <Mail className="size-4 text-muted-foreground mr-2 shrink-0" />
                  <input
                    type="email"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    placeholder="new-owner@email.com"
                    className="w-full bg-transparent font-medium text-foreground outline-none"
                    autoFocus
                  />
                </div>
              </div>
            )}
          </div>

          {/* Info callout */}
          <div className="flex items-center gap-2.5 rounded-[var(--radius-lg)] bg-[var(--surface-muted)] p-3 text-[12px] text-muted-foreground">
            <Info className="size-4 text-muted-foreground shrink-0" />
            <span>
              The previous link (sent 9 Nov, 10:24) stops working. The new link
              is valid for 72 hours.
            </span>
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
            onClick={handleConfirm}
            className="gap-2"
          >
            <span>Send new link</span>
            <Send className="size-4" />
          </Button>
        </div>
      </div>
    </Modal>
  )
}

