import type { Meta, StoryObj } from '@storybook/react-vite'
import { Avatar, AvatarFallback, AvatarImage } from './avatar'

const square_image = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#2563eb"/><circle cx="48" cy="38" r="16" fill="#fff"/><rect x="20" y="60" width="56" height="30" rx="14" fill="#fff"/></svg>'
)}`

const wide_image = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="96"><rect width="320" height="96" fill="#0ea5e9"/><circle cx="60" cy="48" r="28" fill="#fff"/><rect x="120" y="30" width="170" height="36" rx="18" fill="#fff"/></svg>'
)}`

const meta = {
  title: 'Components/Avatar',
  component: Avatar,
} satisfies Meta<typeof Avatar>

export default meta
type Story = StoryObj<typeof meta>

export const WithImage: Story = {
  render: () => (
    <Avatar>
      <AvatarImage src={square_image} alt="Maria Silva" />
      <AvatarFallback>MS</AvatarFallback>
    </Avatar>
  ),
}

export const Fallback: Story = {
  render: () => (
    <Avatar>
      <AvatarImage src="/imagem-inexistente.png" alt="Maria Silva" />
      <AvatarFallback>MS</AvatarFallback>
    </Avatar>
  ),
}

export const SingleInitial: Story = {
  render: () => (
    <Avatar>
      <AvatarFallback>M</AvatarFallback>
    </Avatar>
  ),
}

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Avatar className="size-9">
        <AvatarFallback>MS</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>MS</AvatarFallback>
      </Avatar>
      <Avatar className="h-12 w-12">
        <AvatarFallback>MS</AvatarFallback>
      </Avatar>
    </div>
  ),
}

export const OnPrimary: Story = {
  render: () => (
    <div className="bg-primary-deeper p-4">
      <Avatar tone="on_primary">
        <AvatarFallback className="bg-primary-foreground/20 text-primary-foreground">
          MS
        </AvatarFallback>
      </Avatar>
    </div>
  ),
}

export const NonSquareImage: Story = {
  render: () => (
    <Avatar>
      <AvatarImage src={wide_image} alt="Foto panorâmica" />
      <AvatarFallback>FP</AvatarFallback>
    </Avatar>
  ),
}
