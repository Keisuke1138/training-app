import { useState } from 'react'
import { PRESET_PLANS } from '../../domain/presets'
import Button from '../../ui/Button'
import Card from '../../ui/Card'
import SectionHeading from '../../ui/SectionHeading'

const dailyPlans = PRESET_PLANS.filter(plan => plan.group === 'daily')
const weeklyPlans = PRESET_PLANS.filter(plan => plan.group === 'weekly')
const days = ['月曜', '火曜', '水曜', '木曜', '金曜', '土曜', '日曜']

export default function PresetPicker({ onSelect }: { onSelect: (key: string) => void }) {
  const [key, setKey] = useState('daily-balance')
  const selected = dailyPlans.find(plan => plan.key === key)!
  return (
    <div className="space-y-4">
      <section className="space-y-3">
        <SectionHeading>毎日プラン</SectionHeading>
        <p className="text-sm text-slate-400">
          毎日なにかしら動くプラン。筋トレの部位を日ごとに入れ替え、あいだに有酸素と回復の日を挟みます。
        </p>
        <p>重点的に鍛えたいところ</p>
        <div className="flex flex-wrap gap-2">
          {dailyPlans.map(plan => (
            <Button
              key={plan.key}
              variant="secondary"
              aria-pressed={plan.key === key}
              onClick={() => setKey(plan.key)}
            >
              {plan.focus}
            </Button>
          ))}
        </div>
        <ul className="space-y-2">
          {selected.week.map((name, index) => (
            <li key={days[index]} className="flex justify-between gap-3">
              <span>{days[index]}</span>
              <span>{name}</span>
            </li>
          ))}
        </ul>
        <Button className="w-full" onClick={() => onSelect(selected.key)}>この毎日プランにする</Button>
      </section>
      <section className="space-y-2">
        <SectionHeading>週3〜5回のプラン</SectionHeading>
        {weeklyPlans.map(plan => (
          <Card key={plan.key}>
            <h3 className="font-bold">{plan.name}</h3>
            <p>{plan.description}</p>
            <Button onClick={() => onSelect(plan.key)}>このプランにする</Button>
          </Card>
        ))}
      </section>
    </div>
  )
}
