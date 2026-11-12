import { useId, useState } from 'react'
import { ActionDialog } from '#/components/ui/action-dialog'
import { Button } from '#/components/ui/button'
import checkIcon from '../assets/check-18.svg'
import chevronDownIcon from '../assets/chevron-down-select-16.svg'
import printerIcon from '../assets/printer-blue-18.svg'
import regenerateIcon from '../assets/regenerate-24.svg'
import xIcon from '../assets/x-red-18.svg'
import { regenerationReasons } from './tables-fixtures'

interface RegenerateDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tableName: string
  onConfirm: (reason: string) => void
}

export function RegenerateDialog({
  open,
  onOpenChange,
  tableName,
  onConfirm,
}: RegenerateDialogProps) {
  const [reason, setReason] = useState<string>(regenerationReasons[0])
  const reasonId = useId()

  const consequences = [
    {
      icon: xIcon,
      text: 'Guests who scan the old QR see “This QR is no longer valid. Please ask our staff.”',
    },
    {
      icon: checkIcon,
      text: `Orders already placed at ${tableName} are not affected.`,
    },
    { icon: printerIcon, text: 'Print the new card and swap it on the table.' },
  ]

  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-[540px]"
      icon={<img src={regenerateIcon} alt="" width={24} height={24} />}
      iconTileClassName="bg-danger-soft"
      title={`Regenerate the QR for ${tableName}?`}
      description="The QR printed on the table stops working right away. This can’t be undone."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep Current QR
          </Button>
          <Button variant="destructive" onClick={() => onConfirm(reason)}>
            Regenerate QR
          </Button>
        </>
      }
    >
      <ul className="flex flex-col gap-2.5">
        {consequences.map((item) => (
          <li key={item.text} className="flex items-start gap-2.5">
            <img
              src={item.icon}
              alt=""
              width={18}
              height={18}
              className="mt-px shrink-0"
            />
            <span className="text-[13px] leading-normal">{item.text}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <label htmlFor={reasonId} className="text-[13px]">
          <span className="font-semibold">Reason</span>{' '}
          <span className="text-muted-foreground">
            · saved to the activity log
          </span>
        </label>
        <div className="relative">
          <select
            id={reasonId}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="h-11 w-full appearance-none rounded-full border border-[var(--border-strong)] bg-card pr-10 pl-[19px] text-[13px] outline-none focus:border-primary"
          >
            {regenerationReasons.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <img
            src={chevronDownIcon}
            alt=""
            width={16}
            height={16}
            className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
          />
        </div>
      </div>
    </ActionDialog>
  )
}
