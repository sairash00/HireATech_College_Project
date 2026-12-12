import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * shadcn/ui's class helper: conditional classes with Tailwind conflict
 * resolution. Components in `src/components/ui` use this convention so new
 * shadcn components can be dropped in without changing the setup.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
