import type { ComponentProps } from 'react'
import { cn } from '../utils/cn'

export function CornerButton({ className, type = 'button', ...props }: ComponentProps<'button'>) {
  return (
    <button
      className={cn(
        'fixed z-20 inline-flex items-center justify-center',
        'top-1 right-1 size-7 text-[20px]',
        'rounded-md bg-transparent text-muted-foreground',
        'hover:text-primary focus-visible:outline-2 focus-visible:outline-focus',
        className,
      )}
      type={type}
      {...props}
    />
  )
}
