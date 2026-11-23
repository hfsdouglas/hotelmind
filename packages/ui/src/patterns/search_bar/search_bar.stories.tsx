import type { Meta, StoryObj } from '@storybook/react-vite'
import { DatePicker } from '../../components/date_picker/date_picker'
import { Label } from '../../components/label/label'
import { SearchBar } from './search_bar'

const meta = {
  title: 'Patterns/SearchBar',
  component: SearchBar,
  args: { onSearch: () => undefined },
  decorators: [
    Story => (
      <div className="w-[560px]">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SearchBar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithValue: Story = { args: { defaultValue: 'Maria' } }

export const WithAddon: Story = {
  args: {
    addon: (
      <>
        <div>
          <Label htmlFor="addon-inicio" className="sr-only">
            Início
          </Label>
          <DatePicker id="addon-inicio" className="w-36" />
        </div>
        <div>
          <Label htmlFor="addon-fim" className="sr-only">
            Fim
          </Label>
          <DatePicker id="addon-fim" className="w-36" />
        </div>
      </>
    ),
  },
  decorators: [
    Story => (
      <div className="w-[860px]">
        <Story />
      </div>
    ),
  ],
}
