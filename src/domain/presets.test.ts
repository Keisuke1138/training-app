import { expect, test } from 'vitest'
import { POSE_MUSCLES } from './muscles'
import { POSE_KEY_BY_SEED_NAME, PRESET_PLANS } from './presets'

test('daily plans fill the week with defined routines and alternate primary muscles', () => {
  const plans = PRESET_PLANS.filter((plan) => plan.group === 'daily')
  expect(plans).toHaveLength(5)
  for (const plan of plans) {
    expect(plan.week).toHaveLength(7)
    const days = plan.week.map((name) => {
      expect(name).not.toBeNull()
      const routine = plan.routines.find((item) => item.name === name)
      expect(routine).toBeDefined()
      return new Set(routine!.items.flatMap((item) => {
        const key = POSE_KEY_BY_SEED_NAME[item.exerciseName]
        expect(key).toBeDefined()
        return POSE_MUSCLES[key].primary.filter((muscle) => muscle !== 'abs' && muscle !== 'cardio')
      }))
    })
    for (let day = 0; day < 7; day++) {
      expect([...days[day]].filter((muscle) => days[(day + 1) % 7].has(muscle)), `${plan.key} day ${day}`)
        .toEqual([])
    }
  }
})
