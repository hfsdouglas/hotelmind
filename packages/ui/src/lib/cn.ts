import { type ClassValue, clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// The design-system type scale (`text-body-sm`, `text-label-lg`...) must be
// merged as font sizes, not mistaken for text colors.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [
        {
          text: [
            'display-total',
            'headline-lg',
            'headline-md',
            'title-sm',
            'body-md',
            'body-sm',
            'label-lg',
            'label-sm',
            'label-xs',
            'mono-md',
            'mono-sm',
          ],
        },
      ],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
