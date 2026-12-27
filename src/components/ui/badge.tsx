import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[hsl(var(--primary)/0.12)] text-[hsl(var(--primary))]',
        secondary: 'bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]',
        warning: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
        destructive: 'bg-[hsl(var(--destructive)/0.14)] text-[hsl(var(--destructive))]',
        outline: 'border border-[hsl(var(--border))] text-[hsl(var(--foreground))]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />
}
