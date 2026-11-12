import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import type { LinkProps } from '@tanstack/react-router'

export interface Crumb {
  label: string
  to?: LinkProps['to']
}

interface PageHeaderProps {
  crumbs: readonly Crumb[]
  title: string
  /** Rendered right after the title (e.g. a status badge). */
  titleAdornment?: ReactNode
  /** A line under the title (e.g. supplier and date). */
  subtitle?: ReactNode
  /** Rendered between the title block and the actions (e.g. a tab switch). */
  center?: ReactNode
  /** Rendered at the right edge; wraps under the title on narrow screens. */
  actions?: ReactNode
}

/** Breadcrumb, title and action row shared by every back-office page. */
function PageHeader({
  crumbs,
  title,
  titleAdornment,
  subtitle,
  center,
  actions,
}: PageHeaderProps) {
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
        {subtitle ? (
          <p className="text-[13px] text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
      {center}
      {actions ? (
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      ) : null}
    </div>
  )
}

export { PageHeader }
