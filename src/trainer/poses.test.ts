import { expect, it } from 'vitest'
import type { PoseKey } from '../domain/types'
import { POSES } from './poses'

it('defines all joints for every pose', () => {
  const keys: PoseKey[] = ['pushup', 'squat', 'lunge', 'crunch', 'backExtension', 'plank', 'stretch', 'bandRow',
    'bandChestPress', 'bandShoulderPress', 'bandCurl', 'bandSquat', 'hipLift', 'calfRaise', 'bandTriceps', 'run',
    'walk']
  expect(Object.keys(POSES).sort()).toEqual([...keys].sort())
  for (const key of keys) {
    for (const pose of [POSES[key].a, POSES[key].b]) {
      for (const joint of ['head', 'shoulder', 'hip']) expect(pose[joint]).toBeDefined()
      for (const joint of ['elbow', 'hand', 'knee', 'foot', 'toe']) {
        expect(Boolean(pose[joint] || (pose[joint + 'L'] && pose[joint + 'R']))).toBe(true)
      }
    }
  }
})
