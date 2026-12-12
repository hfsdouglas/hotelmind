import type { Meta, StoryObj } from '@storybook/react-vite'
import { Badge } from '../badge/badge'
import { StatusDot } from './status_dot'

const meta = {
  title: 'Components/StatusDot',
  component: StatusDot,
} satisfies Meta<typeof StatusDot>

export default meta

export const Tones: StoryObj<typeof meta> = {
  render: () => (
    <div className="flex items-center gap-3">
      {(
        [
          'success',
          'warning',
          'destructive',
          'info',
          'primary',
          'muted',
        ] as const
      ).map(tone => (
        <StatusDot key={tone} tone={tone} />
      ))}
    </div>
  ),
}

export const InsideBadge: StoryObj<typeof meta> = {
  render: () => (
    <Badge variant="secondary" className="gap-1.5 rounded-full">
      <StatusDot tone="success" />
      NFC-e
    </Badge>
  ),
}
