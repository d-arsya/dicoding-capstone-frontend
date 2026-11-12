import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'

export interface Crumb {
  label: string
  /** Typed loosely: crumbs link to routes that may not exist yet. */
  to?: '/settings/tax' | '/settings/products' | '/settings/tables'
}

interface SettingsPageHeaderProps {
  crumbs: readonly Crumb[]
  title: string
  /** Rendered right after the title (e.g. a status badge). */
  titleAdornment?: ReactNode
  /** Rendered at the right edge; wraps under the title on narrow screens. */
  actions?: ReactNode
  /** Rendered between the title block and the actions (e.g. a tab switch). */
  center?: ReactNode
}

function SettingsPageHeader({
  crumbs,
  title,
  titleAdornment,
  actions,
  center,
}: SettingsPageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-[12px] text-muted-foreground">
          {crumbs.map((crumb, index) => (
            <span key={crumb.label}>
              {index > 0 ? ' › ' : null}
              {crumb.to ? (
                <Link to={crumb.to} className="hover:underline">
                  {crumb.label}
                </Link>
              ) : (
                crumb.label
              )}
            </span>
          ))}
        </p>
        <div className="flex items-center gap-2.5">
          <h1 className="text-[24px] leading-[1.2] font-bold tracking-[-0.5px] md:text-[28px]">
            {title}
          </h1>
          {titleAdornment}
        </div>
      </div>
      {center}
      {actions ? (
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </div>
  )
}

export { SettingsPageHeader }
