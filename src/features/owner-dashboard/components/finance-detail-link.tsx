import { Link } from '@tanstack/react-router'
import { buttonVariants } from '#/components/ui/button'
import { cn } from '#/lib/utils'

interface FinanceDetailLinkProps {
  className?: string
}

function FinanceDetailLink({ className }: FinanceDetailLinkProps) {
  return (
    <Link
      to="/dashboard/finance"
      className={cn(
        buttonVariants({ variant: 'outline' }),
        'h-11 px-[21px] text-[13px]',
        className,
      )}
    >
      Finance Detail
    </Link>
  )
}

export { FinanceDetailLink }
