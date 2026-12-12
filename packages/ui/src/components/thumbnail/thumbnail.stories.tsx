import type { Meta, StoryObj } from '@storybook/react-vite'
import { Utensils } from 'lucide-react'
import { Thumbnail } from './thumbnail'

const meta = {
  title: 'Components/Thumbnail',
  component: Thumbnail,
  args: { fallback: <Utensils className="size-4" /> },
} satisfies Meta<typeof Thumbnail>

export default meta

const IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><rect width='40' height='40' fill='%23b9d3f5'/><circle cx='20' cy='20' r='11' fill='%2300468c'/></svg>"

export const Fallback: StoryObj<typeof meta> = {}

export const WithImage: StoryObj<typeof meta> = {
  args: { src: IMAGE, alt: 'Prato' },
}

export const Large: StoryObj<typeof meta> = {
  args: { src: IMAGE, alt: 'Prato', className: 'size-11' },
}
