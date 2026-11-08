import { Tabs } from '@base-ui/react/tabs'
import { cn } from '#/lib/utils'

interface TabItem {
  label: string
  value: string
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

export { SegmentedTabs }
export type { SegmentedTabsProps, TabItem }
