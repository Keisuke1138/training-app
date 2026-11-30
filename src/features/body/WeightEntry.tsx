import { useState } from 'react'
import { saveBodyLog } from '../../data/body'
import Button from '../../ui/Button'
import NumberField from '../../ui/NumberField'

function WeightEntryForm({
  date,
  initial,
  onSaved
}: {
  date: string
  initial?: number
  onSaved?: () => void
}) {
  const [value, setValue] = useState(initial?.toString() ?? '')
  const [error, setError] = useState('')
  return <form className="space-y-2" onSubmit={e => {
    e.preventDefault()
    void saveBodyLog(date, value.trim() === '' ? NaN : Number(value)).then(() => {
      setError('')
      onSaved?.()
    }).catch(e => setError(e.message))
  }}>
    <NumberField label="体重 (kg)" value={value} onChange={setValue} error={error || undefined} />
    <Button type="submit">記録</Button>
  </form>
}

export default function WeightEntry(props: Parameters<typeof WeightEntryForm>[0]) {
  return <WeightEntryForm key={`${props.date}:${props.initial}`} {...props} />
}
