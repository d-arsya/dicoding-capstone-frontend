import { Link } from '@tanstack/react-router'
import { PageHeader } from '#/components/layout/page-header'
import { CountingView } from './counting-view'
import { PostedView } from './posted-view'
import { ReviewView } from './review-view'
import { useOpnameStore } from './opname-store'
import { sheetCrumbs } from './sheet-crumbs'

/** One opname document; which step it shows follows the document's status. */
export function SheetPage({ opnameId }: { opnameId: string }) {
  const sheet = useOpnameStore((state) =>
    state.sheets.find((entry) => entry.id === opnameId),
  )

  if (!sheet) {
    return (
      <div className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-5 md:px-5">
        <PageHeader crumbs={sheetCrumbs(opnameId)} title="Count not found" />
        <p className="text-[13px] text-muted-foreground">
          This count isn’t in this session.{' '}
          <Link
            to="/inventory/stock-opname"
            className="font-semibold underline"
          >
            Back to Stock Opname
          </Link>
        </p>
      </div>
    )
  }
  if (sheet.status === 'counting') return <CountingView sheet={sheet} />
  if (sheet.status === 'review') return <ReviewView sheet={sheet} />
  return <PostedView sheet={sheet} />
}
