import { describe, expect, it } from 'vitest'
import { guideFrame, REP_SECONDS } from './guide'

describe('guideFrame', () => {
  it('counts down before starting', () => {
    for (const [time, countdown] of [[0, 3], [1, 2], [2, 1]]) {
      expect(guideFrame({ kind: 'hold', targetSec: 5 }, time)).toEqual({
        countdown, count: 0, remainingSec: null, poseT: 0, cueIndex: 0, done: false,
      })
    }
  })

  it('counts reps at every tempo boundary', () => {
    for (const repSeconds of Object.values(REP_SECONDS)) {
      const mode = { kind: 'reps' as const, target: 2, repSeconds }
      expect(guideFrame(mode, 3 + repSeconds - 0.001).count).toBe(0)
      expect(guideFrame(mode, 3 + repSeconds + 0.000001).count).toBe(1)
      expect(guideFrame(mode, 3 + 2 * repSeconds + 0.000001)).toMatchObject({ count: 2, done: true, poseT: 0 })
    }
  })

  it('follows the rep pose curve and cues', () => {
    const mode = { kind: 'reps' as const, target: 2, repSeconds: 1 }
    for (const [p, pose, cue] of [[0, 0, 0], [0.21, 0.5, 0], [0.42, 1, 0], [0.5, 1, 1],
      [0.71, 0.5, 1], [0.92, 0, 1]]) {
      const frame = guideFrame(mode, 3 + p)
      expect(frame.poseT).toBeCloseTo(pose)
      expect(frame.cueIndex).toBe(cue)
    }
  })

  it('tracks holds and timed or open cardio', () => {
    expect(guideFrame({ kind: 'hold', targetSec: 3 }, 4)).toMatchObject({ count: 1, remainingSec: 2 })
    expect(guideFrame({ kind: 'hold', targetSec: 3 }, 4).poseT).toBeCloseTo(0.5)
    expect(guideFrame({ kind: 'hold', targetSec: 3 }, 6)).toMatchObject({ count: 3, remainingSec: 0, done: true })
    expect(guideFrame({ kind: 'cardio', targetSec: 2, period: 4 }, 4)).toMatchObject({
      count: 1, remainingSec: 1, done: false,
    })
    expect(guideFrame({ kind: 'cardio', targetSec: 2, period: 4 }, 4).poseT).toBeCloseTo(0.5)
    expect(guideFrame({ kind: 'cardio', targetSec: 2, period: 4 }, 5)).toMatchObject({ remainingSec: 0, done: true })
    expect(guideFrame({ kind: 'cardio', period: 4 }, 8)).toMatchObject({ count: 5, remainingSec: null, done: false })
  })
})
