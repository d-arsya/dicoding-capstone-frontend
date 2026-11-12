import type { ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { cn } from '#/lib/utils'
import closeIcon from './assets/close-18.svg'

interface ActionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  /**
   * Icon shown in a tile above the title. Without one, the title sits beside
   * the close button.
   */
  icon?: ReactNode
  iconTileClassName?: string
  children?: ReactNode
  footer?: ReactNode
  className?: string
}

/** Confirmation / form dialog. A bottom sheet below `sm`, centered above. */
function ActionDialog({
  open,
  onOpenChange,
  title,
  description,
  icon,
  iconTileClassName,
  children,
  footer,
  className,
}: ActionDialogProps) {
  const closeButton = (
    <Dialog.Close
      aria-label="Close"
      className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
    >
      <img src={closeIcon} alt="" width={18} height={18} />
    </Dialog.Close>
  )

  const heading = (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Dialog.Title className="text-[22px] leading-tight font-bold">
        {title}
      </Dialog.Title>
      {description ? (
        <Dialog.Description className="text-[14px] leading-normal text-muted-foreground">
          {description}
        </Dialog.Description>
      ) : null}
    </div>
  )

  return (
    <Dialog.Root open={open} onOpenChange={(next) => onOpenChange(next)}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-primary/40 transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto sm:items-center sm:p-8">
          <Dialog.Popup
            className={cn(
              'relative flex max-h-[92vh] w-full max-w-[520px] flex-col gap-5 overflow-y-auto rounded-t-[26px] bg-card p-6 text-card-foreground shadow-[0_10px_15px_rgb(34_46_80/0.15)] outline-none transition-[transform,opacity] data-[ending-style]:translate-y-4 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-4 data-[starting-style]:opacity-0 sm:rounded-[26px] sm:p-8',
              className,
            )}
          >
            {icon ? (
              <>
                <div className="flex items-start justify-between">
                  <span
                    className={cn(
                      'flex size-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--primary-soft)]',
                      iconTileClassName,
                    )}
                  >
                    {icon}
                  </span>
                  {closeButton}
                </div>
                {heading}
              </>
            ) : (
              <div className="flex items-start justify-between gap-4">
                {heading}
                {closeButton}
              </div>
            )}
            {children}
            {footer ? (
              <div className="flex flex-wrap justify-end gap-3 pt-1">
                {footer}
              </div>
            ) : null}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export { ActionDialog }
export type { ActionDialogProps }
