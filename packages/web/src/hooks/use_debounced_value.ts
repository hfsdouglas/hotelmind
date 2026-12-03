import { useEffect, useState } from 'react'

/** Returns `value` once it has stayed unchanged for `delay_ms`. */
export function useDebouncedValue<T>(value: T, delay_ms: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay_ms)
    return () => clearTimeout(timer)
  }, [value, delay_ms])

  return debounced
}
