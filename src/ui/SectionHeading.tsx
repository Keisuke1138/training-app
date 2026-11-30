import type { ReactNode } from 'react'

export default function SectionHeading({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 text-sm font-bold text-slate-400">{children}</h2>
}
