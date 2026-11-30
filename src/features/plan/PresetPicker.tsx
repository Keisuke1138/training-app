import { PRESET_PLANS } from '../../domain/presets'
import Button from '../../ui/Button'
import Card from '../../ui/Card'
import SectionHeading from '../../ui/SectionHeading'

export default function PresetPicker({ onSelect }: { onSelect: (key: string) => void }) {
  return (
    <section className="space-y-2">
      <SectionHeading>おすすめプラン</SectionHeading>
      {PRESET_PLANS.map(plan => (
        <Card key={plan.key}>
          <h3 className="font-bold">{plan.name}</h3>
          <p>{plan.description}</p>
          <Button onClick={() => onSelect(plan.key)}>このプランにする</Button>
        </Card>
      ))}
    </section>
  )
}
