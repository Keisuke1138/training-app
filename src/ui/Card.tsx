import type { ReactNode } from 'react'

export default function Card({
  children
}: {
  children: ReactNode
}) {
  return <div className="rounded-xl bg-slate-800 p-4 space-y-3">
    {children}
  </div>
}
