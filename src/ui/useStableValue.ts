import { useState } from 'react'

export function useStableValue<T>(value: T | undefined): T | undefined {
  const [previous, setPrevious] = useState(value)
  if (value !== undefined && value !== previous) setPrevious(value)
  return value ?? previous
}
