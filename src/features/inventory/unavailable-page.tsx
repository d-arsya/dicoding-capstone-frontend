import { PageHeader } from '#/components/layout/page-header'
import { FeedbackState } from '#/components/ui/feedback-state'

type UnavailablePageProps = {
  title: string
  detail?: string | undefined
}

export function UnavailablePage({ title, detail }: UnavailablePageProps) {
  return (
    <section className="space-y-5">
      <PageHeader
        crumbs={[{ label: 'Inventori' }, { label: title }]}
        title={title}
      />
      <FeedbackState
        title="Belum tersedia"
        description={
          detail ??
          'Backend saat ini belum menyediakan capability untuk fitur ini.'
        }
      />
    </section>
  )
}
