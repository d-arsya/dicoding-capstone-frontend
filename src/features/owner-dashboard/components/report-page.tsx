import type { ReactNode } from 'react'
import { PageHeader } from '#/components/layout/page-header'
import type { ReportSearch } from '../reporting-search'
import { PeriodControls } from './period-controls'
import { ReportLink } from './report-blocks'

export type ReportingPageProps = {
  tenantId: string
  timezone: string
  search: ReportSearch
  onSearchChange: (search: ReportSearch) => void
}

type ReportPageProps = {
  title: string
  subtitle: string
  search: ReportSearch
  timezone: string
  onSearchChange: (search: ReportSearch) => void
  back?: boolean | undefined
  children: ReactNode
}

export function ReportPage({
  title,
  subtitle,
  search,
  timezone,
  onSearchChange,
  back = false,
  children,
}: ReportPageProps) {
  return (
    <section className="space-y-5 py-5 sm:py-7">
      {back ? (
        <ReportLink to="/dashboard" search={search}>
          ← Kembali ke Dashboard
        </ReportLink>
      ) : null}
      <PageHeader
        crumbs={[{ label: 'Owner' }, { label: title }]}
        title={title}
        subtitle={subtitle}
      />
      <PeriodControls
        key={`${search.period ?? 'today'}:${search.from ?? ''}:${search.to ?? ''}`}
        search={search}
        timezone={timezone}
        onChange={onSearchChange}
      />
      {children}
    </section>
  )
}
