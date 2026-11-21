import type { ReactNode } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { Info, X } from 'lucide-react'
import { cn } from '#/lib/utils'

interface ModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string | undefined
  icon?: ReactNode
  iconContainerClassName?: string
  children?: ReactNode
  footer?: ReactNode
  size?: 'default' | 'wide' | 'sm'
  className?: string
  footerClassName?: string
}

function Modal({
  open,
  onOpenChange,
  title,
  description,
  icon,
  iconContainerClassName,
  children,
  footer,
  size = 'default',
  className,
  footerClassName,
}: ModalProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-primary/45 backdrop-blur-[2px] transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-4 sm:p-8">
          <Dialog.Popup
            className={cn(
              'relative my-auto w-full rounded-[var(--radius-3xl)] bg-card p-6 text-card-foreground shadow-[var(--shadow-elevated)] outline-none transition-[transform,opacity] data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 sm:p-8',
              size === 'wide'
                ? 'max-w-[880px]'
                : size === 'sm'
                  ? 'max-w-[480px]'
                  : 'max-w-[560px]',
              className,
            )}
          >
            <header className="flex items-start gap-3">
              <span
                className={cn(
                  'flex size-11 shrink-0 items-center justify-center rounded-full',
                  iconContainerClassName ?? 'bg-info-soft text-info',
                )}
              >
                {icon ?? <Info aria-hidden="true" className="size-[22px]" />}
              </span>
              <span className="min-w-0 flex-1">
                <Dialog.Title className="text-[20px] sm:text-[22px] leading-tight font-bold">
                  {title}
                </Dialog.Title>
                {description ? (
                  <Dialog.Description className="mt-1 text-[12px] text-muted-foreground">
                    {description}
                  </Dialog.Description>
                ) : null}
              </span>
              <Dialog.Close
                aria-label="Tutup dialog"
                className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-muted"
              >
                <X aria-hidden="true" className="size-[18px]" />
              </Dialog.Close>
            </header>
            {children ? <div className="mt-5">{children}</div> : null}
            {footer ? (
              <footer
                className={cn(
                  'mt-5 flex items-center justify-end gap-3',
                  footerClassName,
                )}
              >
                {footer}
              </footer>
            ) : null}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export { Modal }

interface DrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string | undefined
  /** Avatar atau ikon di kiri judul. */
  icon?: ReactNode | undefined
  children: ReactNode
  footer?: ReactNode
  /**
   * `right` (default) is a bottom sheet on phones and a right panel from `md`.
   * `left` is a left-hand panel at every size, used for navigation menus.
   */
  side?: 'left' | 'right'
}

function Drawer({
  open,
  onOpenChange,
  title,
  description,
  icon,
  children,
  footer,
  side = 'right',
}: DrawerProps) {
  const left = side === 'left'
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-40 bg-primary/45 transition-opacity data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Viewport
          className={cn(
            'fixed inset-0 z-50 flex',
            left ? 'items-stretch justify-start' : 'items-end justify-end',
          )}
        >
          <Dialog.Popup
            className={cn(
              'overflow-y-auto bg-card p-6 shadow-[var(--shadow-elevated)] outline-none transition-transform sm:p-8',
              left
                ? 'h-full w-[min(320px,85vw)] rounded-r-[var(--radius-3xl)] data-[ending-style]:-translate-x-full data-[starting-style]:-translate-x-full'
                : 'max-h-[88vh] w-full rounded-t-[var(--radius-3xl)] data-[ending-style]:translate-y-full data-[starting-style]:translate-y-full md:h-full md:max-h-none md:max-w-[480px] md:rounded-none md:rounded-l-[var(--radius-3xl)] md:data-[ending-style]:translate-x-full md:data-[ending-style]:translate-y-0 md:data-[starting-style]:translate-x-full md:data-[starting-style]:translate-y-0',
            )}
          >
            <header className="flex items-start gap-3">
              {icon ? <span className="shrink-0">{icon}</span> : null}
              <span className="min-w-0 flex-1">
                <Dialog.Title className="text-[22px] leading-tight font-bold">
                  {title}
                </Dialog.Title>
                {description ? (
                  <Dialog.Description className="mt-1 text-[12px] text-muted-foreground">
                    {description}
                  </Dialog.Description>
                ) : null}
              </span>
              <Dialog.Close
                aria-label="Tutup drawer"
                className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card hover:bg-muted"
              >
                <X aria-hidden="true" className="size-[18px]" />
              </Dialog.Close>
            </header>
            <div className="mt-5">{children}</div>
            {footer ? (
              <footer className="mt-5 flex flex-wrap justify-end gap-3">
                {footer}
              </footer>
            ) : null}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export { Drawer }
export type { DrawerProps, ModalProps }
