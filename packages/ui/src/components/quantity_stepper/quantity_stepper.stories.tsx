import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { QuantityStepper } from './quantity_stepper'

const meta = {
  title: 'Components/QuantityStepper',
  component: QuantityStepper,
  args: { value: 1, onValueChange: () => {} },
} satisfies Meta<typeof QuantityStepper>

export default meta

export const Default: StoryObj<typeof meta> = {
  render: args => {
    const [value, setValue] = useState(2)
    return <QuantityStepper {...args} value={value} onValueChange={setValue} />
  },
}

export const Disabled: StoryObj<typeof meta> = {
  args: { value: 3, disabled: true },
}

export const WithLimits: StoryObj<typeof meta> = {
  render: args => {
    const [value, setValue] = useState(1)
    return (
      <QuantityStepper
        {...args}
        value={value}
        onValueChange={setValue}
        min={1}
        max={3}
      />
    )
  },
}
