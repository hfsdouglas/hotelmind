import type { Meta, StoryObj } from '@storybook/react-vite'
import { SidebarSearch } from './sidebar_search'

const meta = {
  title: 'Patterns/SidebarSearch',
  component: SidebarSearch,
  args: { value: '', onChange: () => undefined, onClear: () => undefined },
  decorators: [
    Story => (
      <div className="w-80 rounded-lg bg-primary-deep p-3">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SidebarSearch>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithValue: Story = { args: { value: 'Reservas' } }
