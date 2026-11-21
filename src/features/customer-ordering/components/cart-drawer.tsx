import type { ReactNode } from 'react'
import { ShoppingBag } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Drawer } from '#/components/ui/modal'
import { cn } from '#/lib/utils'
import { rupiah } from '../customer-format'

type CartDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  tableName: string
  itemCount: number
  grandTotal: number
  /** Panel chat menempel di kanan: bar tetap tampil di layar lebar, di kiri panel. */
  chatDocked?: boolean | undefined
  children: ReactNode
}

/** Phone and tablet cart: a sticky bottom bar that opens the cart sheet. */
export function CartDrawer({
  open,
  onOpenChange,
  tableName,
  itemCount,
  grandTotal,
  chatDocked = false,
  children,
}: CartDrawerProps) {
  return (
    <>
      {itemCount > 0 ? (
        <div
          className={cn(
            'fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card p-3',
            chatDocked ? 'md:right-(--chat-panel-width)' : 'lg:hidden',
          )}
        >
          <Button
            className="w-full justify-between px-5"
            onClick={() => onOpenChange(true)}
          >
            <span className="flex items-center gap-2">
              <ShoppingBag /> {itemCount} item
            </span>
            <span>{rupiah.format(grandTotal)}</span>
          </Button>
        </div>
      ) : null}

      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        title="Pesanan Anda"
        description={`${tableName} · periksa kembali sebelum mengirim`}
      >
        {children}
      </Drawer>
    </>
  )
}
