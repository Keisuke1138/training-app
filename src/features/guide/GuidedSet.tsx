import { Suspense, useEffect, useRef, useState } from 'react'
import { getSettings, setSetting } from '../../data/settings'
import { formatMuscles, musclesOf } from '../../domain/muscles'
import { formatDuration } from '../../domain/format'
import { COUNTDOWN_SECONDS, guideFrame, REP_SECONDS, type GuideMode } from '../../domain/guide'
import type { Exercise, RoutineItem, SetRecord, SetValues, Settings } from '../../domain/types'
import { validateSetValues } from '../../domain/validation'
import { POSES } from '../../trainer/poses'
import Button from '../../ui/Button'
import NumberField from '../../ui/NumberField'
import { TrainerStageLazy } from './lazy'
import { useSpeech } from './useSpeech'

type Props = {
  exercise: Exercise
  setNumber: number
  target: RoutineItem | undefined
  previous: SetRecord | undefined
  onSave: (values: SetValues) => Promise<void>
  onClose: () => void
}
type Status = 'ready' | 'running' | 'paused' | 'confirm' | 'cardio' | 'saving' | 'failed'
type Tempo = NonNullable<Settings['guideTempo']>

export default function GuidedSet({ exercise, setNumber, target, previous, onSave, onClose }: Props) {
  const [tempo, setTempo] = useState<Tempo>('normal')
  const [voice, setVoice] = useState(true)
  const [status, setStatus] = useState<Status>('ready')
  const [elapsed, setElapsed] = useState(0)
  const [distance, setDistance] = useState(() => String(target?.distanceKm ?? previous?.distanceKm ?? ''))
  const [error, setError] = useState('')
  const clock = useRef(0)
  const last = useRef(0)
  const announced = useRef(0)
  const started = useRef(false)
  const saving = useRef(false)
  const failedValues = useRef<SetValues | null>(null)
  const speak = useSpeech(voice)
  const pose = exercise.poseKey ? POSES[exercise.poseKey] : undefined
  const mode: GuideMode = exercise.type === 'reps'
    ? { kind: 'reps', target: target?.reps ?? previous?.reps ?? 10, repSeconds: REP_SECONDS[tempo] }
    : exercise.type === 'duration'
      ? { kind: 'hold', targetSec: target?.durationSec ?? previous?.durationSec ?? 30 }
      : { kind: 'cardio', targetSec: target?.durationSec, period: pose?.period ?? 1 }
  const muscles = musclesOf(exercise)
  const muscleText = formatMuscles(muscles ?? { primary: [], secondary: [] })
  const frame = guideFrame(mode, elapsed)
  const performed = Math.max(0, elapsed - COUNTDOWN_SECONDS)

  useEffect(() => {
    let active = true
    void getSettings().then(settings => {
      if (active) {
        setTempo(settings.guideTempo ?? 'normal')
        setVoice(settings.guideVoice ?? true)
      }
    }).catch(() => {})
    return () => { active = false }
  }, [])

  async function save(values: SetValues) {
    if (saving.current) return
    saving.current = true
    setStatus('saving')
    setError('')
    try {
      await onSave(values)
      onClose()
    } catch (err) {
      failedValues.current = values
      setError(err instanceof Error ? err.message : String(err))
      setStatus('failed')
    } finally {
      saving.current = false
    }
  }

  useEffect(() => {
    if (status !== 'running') return
    last.current = performance.now()
    let id = 0
    const tick = (now: number) => {
      clock.current += Math.max(0, now - last.current) / 1000
      last.current = now
      const next = guideFrame(mode, clock.current)
      setElapsed(clock.current)
      if (next.countdown === null && !started.current) {
        started.current = true
        speak('はじめ')
      }
      if (mode.kind === 'reps' && next.count > announced.current) {
        for (let count = announced.current + 1; count <= next.count; count++) {
          speak(String(count))
          try { navigator.vibrate?.(30) } catch { /* Vibration is optional. */ }
        }
        announced.current = next.count
      }
      if (next.done) {
        speak('セット完了')
        if (mode.kind === 'cardio') setStatus('cardio')
        else void save(mode.kind === 'reps' ? { reps: mode.target } : { durationSec: mode.targetSec })
        return
      }
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
    // The clock restarts only when the controls change its state or tempo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, tempo, voice])

  function stop() {
    if (mode.kind === 'reps' ? frame.count === 0 : performed < 1) onClose()
    else setStatus('confirm')
  }

  function savePartial() {
    if (mode.kind === 'cardio') setStatus('cardio')
    else void save(mode.kind === 'reps' ? { reps: frame.count } : { durationSec: Math.floor(performed) })
  }

  function saveCardio() {
    const values = { distanceKm: distance.trim() ? Number(distance) : undefined,
      durationSec: Math.max(1, Math.round(performed)) }
    const invalid = validateSetValues('distance', values)
    if (invalid) setError(invalid)
    else void save(values)
  }

  const targetText = mode.kind === 'reps' ? `${mode.target}回` : mode.targetSec === undefined
    ? '' : formatDuration(mode.targetSec)
  const number = status !== 'ready' && frame.countdown !== null ? frame.countdown
    : mode.kind === 'reps' ? frame.count
      : formatDuration(mode.kind === 'hold' ? frame.remainingSec ?? mode.targetSec : frame.count)
  const cue = status === 'ready' ? '「開始」を押してください' : frame.done ? 'セット完了!'
    : frame.countdown !== null ? '準備' : pose?.cues[frame.cueIndex] ?? 'リズムよく'

  return (
    <div role="dialog" aria-label="お手本" className="fixed inset-0 z-50 overflow-y-auto bg-slate-900 p-4 text-white">
      <div className="mx-auto flex min-h-full max-w-md flex-col gap-4">
        <header>
          <h1 className="text-xl font-bold">{exercise.name}</h1>
          <p className="text-slate-400">{setNumber}セット目{targetText && ` ・ 目標 ${targetText}`}</p>
          {muscleText && <p className="text-sm text-slate-400">{muscleText}</p>}
        </header>
        {exercise.poseKey && (
          <Suspense fallback={<p>トレーナーを準備中…</p>}>
            <TrainerStageLazy poseKey={exercise.poseKey} poseT={frame.poseT} highlight={muscles} />
          </Suspense>
        )}
        <div className="text-center">
          <p className="text-8xl tabular-nums">
            {number}
            {mode.kind === 'reps' && (status === 'ready' || frame.countdown === null) && (
              <span className="text-3xl"> / {mode.target}</span>
            )}
          </p>
          <p>{cue}</p>
        </div>
        {error && <p role="alert" className="text-rose-400">{error}</p>}
        {(status === 'confirm' || status === 'failed') && (
          <div className="flex flex-col gap-2">
            <Button onClick={() => {
              if (status === 'failed' && failedValues.current) void save(failedValues.current)
              else savePartial()
            }}>ここまでを記録</Button>
            <Button variant="secondary" onClick={onClose}>記録しない</Button>
          </div>
        )}
        {status === 'cardio' && (
          <div className="space-y-2">
            <NumberField label="距離 (km)" value={distance} onChange={setDistance} />
            <p>経過時間 {formatDuration(Math.max(1, Math.round(performed)))}</p>
            <Button className="w-full" onClick={saveCardio}>記録</Button>
            <Button className="w-full" variant="secondary" onClick={onClose}>記録しない</Button>
          </div>
        )}
        {(['ready', 'running', 'paused'] as Status[]).includes(status) && (
          <div className="flex flex-col gap-2">
            <Button onClick={() => setStatus(status === 'running' ? 'paused' : 'running')}>
              {status === 'ready' ? '開始' : status === 'running' ? '一時停止' : '再開'}
            </Button>
            {mode.kind === 'cardio' && status === 'running' && (
              <Button variant="secondary" onClick={() => setStatus('cardio')}>終了</Button>
            )}
            <Button variant="secondary" onClick={stop}>やめる</Button>
            {mode.kind === 'reps' && (
              <div className="flex gap-2">
                {(['slow', 'normal', 'fast'] as const).map((value, index) => (
                  <Button key={value} variant="secondary" className="flex-1" aria-pressed={tempo === value}
                    onClick={() => {
                      setTempo(value)
                      clock.current = 0
                      announced.current = 0
                      started.current = false
                      setElapsed(0)
                      setStatus('ready')
                      void setSetting('guideTempo', value).catch(() => {})
                    }}>
                    {['ゆっくり', 'ふつう', 'はやい'][index]}
                  </Button>
                ))}
              </div>
            )}
            <Button variant="secondary" aria-pressed={voice} onClick={() => {
              setVoice(!voice)
              void setSetting('guideVoice', !voice).catch(() => {})
            }}>声でカウント</Button>
          </div>
        )}
      </div>
    </div>
  )
}
