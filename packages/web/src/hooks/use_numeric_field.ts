import { useEffect, useState } from 'react'

/**
 * Text state of a numeric input that reports parsed numbers to the parent and
 * follows external changes of `value` (e.g. clamping) without fighting the
 * user's typing ("", "1.", leading zeros).
 */
export function useNumericField(
  value: number,
  onChange: (value: number) => void
) {
  const [text, setText] = useState(Number.isNaN(value) ? '' : String(value))

  useEffect(() => {
    setText(current => {
      if (Number.isNaN(value)) return current
      return Number(current) === value ? current : String(value)
    })
  }, [value])

  function onChangeText(next_text: string) {
    setText(next_text)
    onChange(next_text === '' ? 0 : Number(next_text))
  }

  return { text, onChangeText }
}
