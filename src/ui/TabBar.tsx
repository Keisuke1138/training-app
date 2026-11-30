import { NavLink } from 'react-router-dom'

const tabs = [
  ['/', 'ホーム'],
  ['/plan', 'プラン'],
  ['/history', '履歴'],
  ['/exercises', '種目'],
  ['/settings', '設定'],
]

export default function TabBar() {
  return (
    <nav aria-label="メインナビゲーション" className="fixed bottom-0 left-0 right-0 mx-auto flex max-w-md bg-slate-800">
      {tabs.map(([to, label]) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) => `flex min-h-14 flex-1 items-center justify-center text-sm ${
            isActive ? 'text-emerald-400' : 'text-slate-300'
          }`}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
