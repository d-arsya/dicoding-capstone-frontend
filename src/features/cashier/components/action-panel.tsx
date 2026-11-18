import type { ReactNode } from 'react'

type ActionPanelProps = {
  title: string
  description: string
  children: ReactNode
}

export function ActionPanel({
  title,
  description,
  children,
}: ActionPanelProps) {
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-muted/30 p-4">
      <div>
        <h3 className="text-[13px] font-bold">{title}</h3>
        <p className="mt-1 text-[11px] leading-5 text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
    </div>
  )
}
