import { useEffect, useState } from 'react'
import { formatDuration } from '../../domain/format'
import Button from '../../ui/Button'

function Timer({
  seconds,
  startKey
}: {
  seconds: number
  startKey: number
}) {
  const [remaining, setRemaining] = useState(seconds)
  const [visible, setVisible] = useState(startKey !== 0)
  useEffect(() => {
    if (!startKey) return
    const end = Date.now() + seconds * 1000
    let notified = false
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000))
      setRemaining(left)
      if (!left && !notified) {
        notified = true
        navigator.vibrate?.(300)
        clearInterval(id)
      }
    }, 1000)
    return () => clearInterval(id)
  }, [seconds, startKey])
  if (!startKey || !visible) return null
  return <aside
    className="fixed bottom-0 left-0 right-0 mx-auto flex max-w-md items-center justify-between bg-slate-800 p-3"
  >
    <span role="timer">
      {remaining ? formatDuration(remaining) : '休憩終了'}
    </span>
    <Button variant="secondary" onClick={() => setVisible(false)}>スキップ</Button>
  </aside>
}

export default function RestTimer(props: {
  seconds: number
  startKey: number
}) {
  return <Timer key={`${props.startKey}:${props.seconds}`} {...props} />
}
