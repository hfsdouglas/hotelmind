import type { Meta, StoryObj } from '@storybook/react-vite'
import { Columns3, ListTree, Table2 } from 'lucide-react'
import { useState } from 'react'
import { SegmentedButton } from './segmented_button'

const meta = {
  title: 'Components/SegmentedButton',
  component: SegmentedButton,
  args: { options: [], value: '', onValueChange: () => {} },
} satisfies Meta<typeof SegmentedButton>

export default meta

type View = 'table' | 'board' | 'timeline'

const views = [
  {
    value: 'table' as const,
    label: 'Table',
    icon: <Table2 className="h-4 w-4" />,
  },
  {
    value: 'board' as const,
    label: 'Board',
    icon: <Columns3 className="h-4 w-4" />,
  },
  {
    value: 'timeline' as const,
    label: 'Timeline',
    icon: <ListTree className="h-4 w-4" />,
  },
]

export const Default: StoryObj<typeof meta> = {
  render: () => {
    const [value, setValue] = useState<View>('table')
    return (
      <div className="w-[420px]">
        <SegmentedButton<View>
          aria-label="Visão"
          options={views}
          value={value}
          onValueChange={setValue}
        />
      </div>
    )
  },
}

export const Md: StoryObj<typeof meta> = {
  render: () => {
    const [value, setValue] = useState<View>('board')
    return (
      <div className="w-[420px]">
        <SegmentedButton<View>
          aria-label="Visão"
          size="md"
          options={views}
          value={value}
          onValueChange={setValue}
        />
      </div>
    )
  },
}

export const WithoutIcon: StoryObj<typeof meta> = {
  render: () => {
    const [value, setValue] = useState<'R$' | '%'>('%')
    return (
      <div className="w-48">
        <SegmentedButton<'R$' | '%'>
          aria-label="Tipo de desconto"
          options={[
            { value: 'R$', label: 'R$' },
            { value: '%', label: '%' },
          ]}
          value={value}
          onValueChange={setValue}
        />
      </div>
    )
  },
}

export const Disabled: StoryObj<typeof meta> = {
  render: () => (
    <div className="w-48">
      <SegmentedButton<'R$' | '%'>
        aria-label="Tipo de desconto"
        disabled
        options={[
          { value: 'R$', label: 'R$' },
          { value: '%', label: '%' },
        ]}
        value="R$"
        onValueChange={() => {}}
      />
    </div>
  ),
}
