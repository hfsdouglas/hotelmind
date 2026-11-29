import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Label } from '../../components/label/label'
import { CnpjInput, type CnpjInputProps } from './cnpj_input'

function ControlledCnpjInput(props: Partial<CnpjInputProps>) {
  const [value, setValue] = useState(props.value ?? '')
  return (
    <div className="w-[320px] space-y-2">
      <Label htmlFor="story-cnpj">CNPJ</Label>
      <CnpjInput
        {...props}
        id="story-cnpj"
        value={value}
        onChange={digits => {
          setValue(digits)
          props.onChange?.(digits)
        }}
      />
    </div>
  )
}

const meta = {
  title: 'Patterns/CnpjInput',
  component: CnpjInput,
  args: { value: '', onChange: () => undefined },
  render: args => <ControlledCnpjInput {...args} />,
} satisfies Meta<typeof CnpjInput>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Filled: Story = { args: { value: '19131243000197' } }
export const Loading: Story = {
  args: { value: '19131243000197', loading: true },
}
export const Disabled: Story = {
  args: { value: '19131243000197', disabled: true },
}
