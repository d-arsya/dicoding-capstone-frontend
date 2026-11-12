import { ActionDialog } from '#/components/ui/action-dialog'
import { Button } from '#/components/ui/button'
import arrowRightIcon from '../assets/arrow-right-20.svg'
import checkIcon from '../assets/check-18.svg'
import percentIcon from '../assets/percent-24.svg'

interface TaxConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentLabel: string
  currentRate: string
  nextLabel: string
  nextRate: string
  onConfirm: () => void
}

export function TaxConfirmDialog({
  open,
  onOpenChange,
  currentLabel,
  currentRate,
  nextLabel,
  nextRate,
  onConfirm,
}: TaxConfirmDialogProps) {
  const consequences = [
    `New orders at the counter and on the QR menu use ${nextRate}.`,
    `Orders already placed, open bills included, keep ${currentRate}.`,
    'The dashboard tax recap uses each order’s own rate.',
  ]

  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={<img src={percentIcon} alt="" width={24} height={24} />}
      title={`Apply ${nextLabel}?`}
      description="The new rate starts with the next order."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={onConfirm}>Apply {nextRate}</Button>
        </>
      }
    >
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-[var(--radius-xl)] border border-border px-[17px] py-[15px]">
          <p className="text-[11px] font-medium text-muted-foreground">
            Current
          </p>
          <p className="text-[20px] leading-tight font-bold sm:text-[22px]">
            {currentLabel}
          </p>
        </div>
        <img
          src={arrowRightIcon}
          alt=""
          width={20}
          height={20}
          className="shrink-0"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-[var(--radius-xl)] border-[2.5px] border-secondary bg-secondary-soft px-[17.5px] py-[15.5px]">
          <p className="text-[11px] font-medium">New</p>
          <p className="text-[20px] leading-tight font-bold sm:text-[22px]">
            {nextLabel}
          </p>
        </div>
      </div>
      <ul className="flex flex-col gap-2.5">
        {consequences.map((text) => (
          <li key={text} className="flex items-start gap-2.5">
            <img
              src={checkIcon}
              alt=""
              width={18}
              height={18}
              className="mt-px shrink-0"
            />
            <span className="text-[13px] leading-normal">{text}</span>
          </li>
        ))}
      </ul>
    </ActionDialog>
  )
}
