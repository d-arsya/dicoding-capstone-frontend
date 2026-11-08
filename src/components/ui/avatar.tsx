import type { ComponentProps } from 'react'
import { cn } from '#/lib/utils'

interface AvatarProps extends ComponentProps<'span'> {
  name: string
  src?: string
}

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

function Avatar({ name, src, className, ...props }: AvatarProps) {
  return (
    <span
      data-slot="avatar"
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary text-[13px] font-bold text-secondary-foreground',
        className,
      )}
      {...props}
    >
      {src ? (
        <img
          src={src}
          alt={`Foto ${name}`}
          loading="lazy"
          width="40"
          height="40"
          className="size-full object-cover"
        />
      ) : (
        getInitials(name)
      )}
    </span>
  )
}

export { Avatar }
export type { AvatarProps }
