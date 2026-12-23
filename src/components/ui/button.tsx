import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
const buttonVariants = cva('btn', {
 variants: { variant: { default:'primary', secondary:'secondary', destructive:'destructive' } },
 defaultVariants: { variant:'default' }
})
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
 ({className,variant,...props},ref)=><button ref={ref} className={twMerge(clsx(buttonVariants({variant}),className))} {...props}/>
)
Button.displayName='Button'
