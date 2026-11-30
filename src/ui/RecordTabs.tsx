import { Link } from 'react-router-dom'

export default function RecordTabs({ current }: { current: 'stats' | 'history' }) {
  return <nav aria-label="記録の表示" className="flex gap-4">
    <Link to="/stats" aria-current={current === 'stats' ? 'page' : undefined}
      className="min-h-11 content-center aria-[current=page]:border-b-2 aria-[current=page]:border-emerald-400">
      グラフ
    </Link>
    <Link to="/history" aria-current={current === 'history' ? 'page' : undefined}
      className="min-h-11 content-center aria-[current=page]:border-b-2 aria-[current=page]:border-emerald-400">
      一覧
    </Link>
  </nav>
}
