import { Menu } from '@base-ui/react/menu'
import moreIcon from '../assets/more-16.svg'

interface TableActionsMenuProps {
  tableName: string
  onViewQr: () => void
  onRegenerate: () => void
}

const itemClass =
  'flex h-10 cursor-pointer items-center rounded-[var(--radius-md)] px-3 text-[13px] font-semibold outline-none data-[highlighted]:bg-muted'

export function TableActionsMenu({
  tableName,
  onViewQr,
  onRegenerate,
}: TableActionsMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`More actions for ${tableName}`}
        className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border bg-card outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/25"
      >
        <img src={moreIcon} alt="" width={16} height={16} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-50">
          <Menu.Popup className="min-w-44 rounded-[var(--radius-lg)] bg-card p-1.5 shadow-[0_10px_15px_rgb(34_46_80/0.15)] outline-none">
            <Menu.Item className={itemClass} onClick={onViewQr}>
              View QR
            </Menu.Item>
            <Menu.Item
              className={`${itemClass} text-danger-foreground`}
              onClick={onRegenerate}
            >
              Regenerate QR…
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
