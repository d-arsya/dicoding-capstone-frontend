import { Tabs } from '@base-ui/react/tabs'
import { cn } from '#/lib/utils'

interface TabItem {
  label: string
  value: string
  disabled?: boolean
}

interface SegmentedTabsProps {
  items: TabItem[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  className?: string
}

function SegmentedTabs({
  items,
  value,
  defaultValue,
  onValueChange,
  className,
}: SegmentedTabsProps) {
  return (
    <Tabs.Root
      value={value}
      defaultValue={defaultValue ?? items[0]?.value}
      onValueChange={(nextValue) => onValueChange?.(String(nextValue))}
      className={cn('w-full', className)}
    >
      <Tabs.List className="grid grid-flow-col auto-cols-fr gap-2">
        {items.map((item) => (
          <Tabs.Tab
            key={item.value}
            value={item.value}
            className="h-9 rounded-full border border-border bg-card px-4 text-[12px] font-semibold text-foreground transition-colors data-[selected]:border-primary data-[selected]:bg-primary data-[selected]:text-primary-foreground"
          >
            {item.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs.Root>
  )
}

interface PillTabsProps {
  items: TabItem[]
  value: string
  onValueChange: (value: string) => void
  /** Stretch the track to its container and share the width between tabs. */
  fullWidth?: boolean
  'aria-label'?: string
  className?: string
}

/** Controlled switch: a bordered pill track with a filled pill on the active tab. */
function PillTabs({
  items,
  value,
  onValueChange,
  fullWidth = false,
  'aria-label': ariaLabel,
  className,
}: PillTabsProps) {
  return (
    <Tabs.Root
      value={value}
      onValueChange={(nextValue) => onValueChange(String(nextValue))}
      className={cn(fullWidth ? 'w-full' : 'w-fit', className)}
    >
      <Tabs.List
        aria-label={ariaLabel}
        className="flex items-start gap-1 rounded-full border border-border bg-card p-[5px]"
      >
        {items.map((item) => (
          <Tabs.Tab
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            className={cn(
              'flex h-9 items-center justify-center rounded-full px-[18px] text-[13px] font-medium whitespace-nowrap text-foreground outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/25 data-[disabled]:cursor-not-allowed data-[disabled]:text-[var(--text-disabled)] aria-selected:bg-primary aria-selected:font-semibold aria-selected:text-primary-foreground',
              fullWidth && 'flex-1',
            )}
          >
            {item.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs.Root>
  )
}

export { PillTabs, SegmentedTabs }
export type { PillTabsProps, SegmentedTabsProps, TabItem }
