export const REP_SECONDS: Record<'slow' | 'normal' | 'fast', number> = { slow: 3.4, normal: 2.6, fast: 1.9 }
export const COUNTDOWN_SECONDS = 3

export type GuideMode =
  | { kind: 'reps'; target: number; repSeconds: number }
  | { kind: 'hold'; targetSec: number }
  | { kind: 'cardio'; targetSec?: number; period: number }

export interface GuideFrame {
  countdown: number | null
  count: number
  remainingSec: number | null
  poseT: number
  cueIndex: 0 | 1
  done: boolean
}

const ease = (x: number) => x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2

export function guideFrame(mode: GuideMode, elapsedSec: number): GuideFrame {
  if (elapsedSec < COUNTDOWN_SECONDS) {
    return { countdown: Math.ceil(COUNTDOWN_SECONDS - elapsedSec), count: 0, remainingSec: null,
      poseT: 0, cueIndex: 0, done: false }
  }
  const t = elapsedSec - COUNTDOWN_SECONDS
  if (mode.kind === 'reps') {
    const count = Math.min(mode.target, Math.floor(t / mode.repSeconds))
    const done = count >= mode.target
    const p = (t % mode.repSeconds) / mode.repSeconds
    const poseT = p < 0.42 ? ease(p / 0.42) : p < 0.5 ? 1 : p < 0.92 ? 1 - ease((p - 0.5) / 0.42) : 0
    return { countdown: null, count, remainingSec: null, poseT: done ? 0 : poseT, cueIndex: p < 0.5 ? 0 : 1, done }
  }
  const target = mode.targetSec
  return {
    countdown: null,
    count: mode.kind === 'hold' ? Math.min(mode.targetSec, Math.floor(t)) : Math.floor(t),
    remainingSec: target === undefined ? null : Math.max(0, Math.ceil(target - t)),
    poseT: 0.5 - 0.5 * Math.cos(2 * Math.PI * t / (mode.kind === 'hold' ? 4 : mode.period)),
    cueIndex: 0,
    done: target !== undefined && t >= target,
  }
}
