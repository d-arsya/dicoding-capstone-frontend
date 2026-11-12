import { ActionDialog } from '#/components/ui/action-dialog'
import { Button } from '#/components/ui/button'
import chatIcon from '../assets/chat-18.svg'
import checkIcon from '../assets/check-18.svg'
import eyeOffLargeIcon from '../assets/eye-off-24.svg'
import eyeOffIcon from '../assets/eye-off-18.svg'

interface HideProductDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  productName: string
  onConfirm: () => void
}

const consequences = [
  {
    icon: eyeOffIcon,
    text: 'Guests and cashiers won’t see it on the QR menu or the counter POS.',
  },
  {
    icon: chatIcon,
    text: 'The chatbot stops suggesting it once its menu updates.',
  },
  {
    icon: checkIcon,
    text: 'Its recipe, options, past orders and reports stay as they are.',
  },
]

export function HideProductDialog({
  open,
  onOpenChange,
  productName,
  onConfirm,
}: HideProductDialogProps) {
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      icon={<img src={eyeOffLargeIcon} alt="" width={24} height={24} />}
      title={`Hide ${productName} from the menu?`}
      description="You can show it again any time from this list."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep on Menu
          </Button>
          <Button onClick={onConfirm}>Hide Product</Button>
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
    </ActionDialog>
  )
}
