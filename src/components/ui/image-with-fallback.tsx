import type { ComponentProps, ReactNode } from 'react'
import { ImageIcon } from 'lucide-react'
import { cn } from '#/lib/utils'

interface ImageWithFallbackProps extends ComponentProps<'img'> {
  wrapperClassName?: string
  fallback?: ReactNode
}

function ImageWithFallback({
  className,
  wrapperClassName,
  fallback,
  alt,
  onError,
  ...props
}: ImageWithFallbackProps) {
  return (
    <span
      className={cn(
        'relative block overflow-hidden bg-muted text-muted-foreground',
        wrapperClassName,
      )}
    >
      <span className="absolute inset-0 flex items-center justify-center">
        {fallback ?? <ImageIcon aria-hidden="true" className="size-6" />}
        <span className="sr-only">Gambar ilustrasi tidak tersedia</span>
      </span>
      <img
        alt={alt}
        loading="lazy"
        className={cn('relative size-full object-cover', className)}
        onError={(event) => {
          event.currentTarget.classList.add('opacity-0')
          onError?.(event)
        }}
        {...props}
      />
    </span>
  )
}

export { ImageWithFallback }
export type { ImageWithFallbackProps }
