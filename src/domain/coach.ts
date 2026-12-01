import { daysUntil, toDateKey, weeklyProgress } from './calc'
import { formatDate, formatDuration, formatSet } from './format'
import { formatTarget, weekdayIndex } from './plan'
import { activeDateKeys, currentStreak, newRecords, partBalance, weightSeries } from './stats'
import type { BodyLog, Exercise, Routine, ScheduleEntry, SetRecord, Settings, Workout } from './types'

export type AdviceTone = 'praise' | 'suggest' | 'warn'
export const TONE_LABELS: Record<AdviceTone, string> = { praise: 'いいね', suggest: '提案', warn: '注意' }
export interface TargetAdjust {
  routineId: string
  exerciseId: string
  field: 'reps' | 'durationSec'
  value: number
  label: string
}
export interface Advice {
  id: string
  tone: AdviceTone
  title: string
  body: string
  link?: { to: string; label: string }
  adjust?: TargetAdjust
}
export interface CoachInput {
  now: Date
  exercises: Exercise[]
  workouts: Workout[]
  sets: SetRecord[]
  bodyLogs: BodyLog[]
  settings: Settings
  routines: Routine[]
  schedule: ScheduleEntry[]
}

const km = (value: number) => Number(value.toFixed(2))
const signedKg = (value: number) => `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(1)}`
const finished = (input: CoachInput) => input.workouts
  .filter((w) => w.endedAt !== null && w.startedAt <= input.now.getTime())
const recent = (input: CoachInput, days: number) => {
  const start = new Date(input.now.getFullYear(), input.now.getMonth(), input.now.getDate())
  start.setDate(start.getDate() - days + 1)
  return finished(input).filter((w) => w.startedAt >= start.getTime())
}
const logs = (input: CoachInput, days?: number) => {
  const today = toDateKey(input.now)
  const all = weightSeries(input.bodyLogs, 'all', today)
  if (days === undefined) return all
  const start = new Date(input.now.getFullYear(), input.now.getMonth(), input.now.getDate())
  start.setDate(start.getDate() - days + 1)
  return all.filter((log) => log.date >= toDateKey(start))
}
const weightWindow = (input: CoachInput) => {
  const series = logs(input, 28)
  if (series.length < 2) return null
  const first = series[0]
  const last = series[series.length - 1]
  const days = daysUntil(last.date, first.date)
  return days >= 7 ? { first, last, days, change: last.weightKg - first.weightKg } : null
}
const focusLink = { to: '/focus', label: '部位から選ぶ' }

function startAndGap(input: CoachInput): Advice[] {
  const workouts = finished(input).sort((a, b) => b.startedAt - a.startedAt)
  if (!workouts.length) return [{
    id: 'start', tone: 'suggest', title: '最初の一歩', body: 'まずは1回、トレーニングを記録してみましょう', link: focusLink,
  }]
  const days = daysUntil(toDateKey(input.now), toDateKey(new Date(workouts[0].startedAt)))
  return days >= 3 ? [{ id: 'gap', tone: 'warn', title: `${days}日あいています`, body: '今日は軽めでも大丈夫。再開しましょう' }] : []
}

function weightPace(input: CoachInput): Advice[] {
  const { targetWeightKg: target, targetDate } = input.settings
  const latest = logs(input).at(-1)
  if (target === undefined || !targetDate || !latest || latest.weightKg <= target) return []
  const days = daysUntil(targetDate, toDateKey(input.now))
  const pace = (latest.weightKg - target) / (days / 7)
  if (days <= 0 || pace <= 1) return []
  return [{
    id: 'weight-pace', tone: 'warn', title: '目標の期限が厳しめです',
    body: `週 ${pace.toFixed(1)} kg のペースが必要です。無理のない目安(週 0.5〜1 kg)に合わせて期限を見直しましょう`,
    link: { to: '/settings', label: '設定を開く' },
  }]
}

function weightAway(input: CoachInput): Advice[] {
  const target = input.settings.targetWeightKg
  const window = weightWindow(input)
  if (target === undefined || !window || Math.abs(window.change) < 0.5 ||
    (window.first.weightKg - target) * window.change <= 0) return []
  const suggestion = window.change > 0 ? '食事と有酸素運動を見直してみましょう' : '食事の量を見直してみましょう'
  return [{ id: 'weight-away', tone: 'warn', title: '体重が目標と逆に動いています',
    body: `直近4週間で ${signedKg(window.change)} kg です。${suggestion}` }]
}

function targetAdvice(input: CoachInput, kind: 'raise' | 'lower'): Advice[] {
  return input.routines.flatMap((routine) => routine.items.flatMap((item): Advice[] => {
    const exercise = input.exercises.find((e) => e.id === item.exerciseId && !e.archived)
    if (!exercise || exercise.type === 'distance') return []
    const field = exercise.type === 'reps' ? 'reps' : 'durationSec'
    const target = item[field]
    if (target === undefined) return []
    const matches = finished(input).filter((w) => w.routineId === routine.id &&
      input.sets.some((s) => s.workoutId === w.id && s.exerciseId === exercise.id))
      .sort((a, b) => b.startedAt - a.startedAt).slice(0, 2)
    if (matches.length < 2) return []
    const values = matches.map((w) => input.sets.filter((s) => s.workoutId === w.id && s.exerciseId === exercise.id)
      .map((s) => s[field] ?? 0))
    const achieved = values.every((v) => v.filter((n) => n >= target).length >= item.sets)
    const missed = values.every((v) => Math.max(...v) < target)
    if (kind === 'raise' ? !achieved : !missed) return []
    const value = kind === 'raise' ? target + (field === 'reps' ? 2 : 10) : Math.max(...values.flat())
    if (value < 1) return []
    const display = field === 'reps' ? `${value}回` : formatDuration(value)
    return [{
      id: `${kind}:${routine.id}:${exercise.id}`, tone: 'suggest',
      title: `${exercise.name}の目標を${kind === 'raise' ? '上げましょう' : '見直しましょう'}`,
      body: kind === 'raise' ? `2回続けて目標を達成しました(${routine.name})`
        : `2回続けて目標に届いていません。まずは${display}から(${routine.name})`,
      adjust: { routineId: routine.id, exerciseId: exercise.id, field, value, label: `目標を${display}にする` },
    }]
  }))
}

function balanceAdvice(input: CoachInput): Advice[] {
  const parts = partBalance(input.exercises, input.workouts, input.sets, input.now).filter((p) => p.key !== 'stamina')
  const missing = parts.filter((p) => p.sets === 0)
  if (parts.reduce((sum, p) => sum + p.sets, 0) < 20 || !missing.length) return []
  return [{ id: 'balance', tone: 'suggest', title: '鍛えていない部位があります',
    body: `直近4週間、${missing.map((p) => p.label).join('・')}を鍛えていません`, link: focusLink }]
}

function cardioAdvice(input: CoachInput): Advice[] {
  const target = input.settings.weeklyCardioKmTarget
  const distance = weeklyProgress(finished(input), input.sets, input.now).cardioKm
  if (target !== undefined) {
    if (weekdayIndex(input.now) < 3 || distance >= target / 2) return []
    return [{ id: 'cardio-week', tone: 'suggest', title: `今週の有酸素があと ${km(target - distance)} km`,
      body: `目標 ${km(target)} km に対して、いま ${km(distance)} km です` }]
  }
  const workouts = recent(input, 14)
  const ids = new Set(workouts.map((w) => w.id))
  if (workouts.length < 4 || input.sets.some((s) => ids.has(s.workoutId) && s.distanceKm !== undefined)) return []
  return [{ id: 'cardio-none', tone: 'suggest', title: '有酸素運動も入れてみましょう',
    body: '直近2週間、有酸素運動の記録がありません' }]
}

function weightLog(input: CoachInput): Advice[] {
  return input.settings.targetWeightKg !== undefined && !logs(input, 7).length
    ? [{ id: 'weight-log', tone: 'suggest', title: '体重を記録しましょう', body: '1週間、体重の記録がありません' }] : []
}

function workoutPraise(input: CoachInput): Advice[] {
  const result: Advice[] = []
  const last = recent(input, 2).sort((a, b) => b.startedAt - a.startedAt)[0]
  if (last) {
    const records = newRecords(last.id, input.exercises, finished(input), input.sets)
    if (records.length) result.push({ id: 'record', tone: 'praise', title: '自己ベスト更新',
      body: `${records.map((r) => r.exercise.name).join('・')}で自己ベストを更新しました` })
  }
  const count = weeklyProgress(finished(input), input.sets, input.now).workoutCount
  if (input.settings.weeklyWorkoutTarget !== undefined && count >= input.settings.weeklyWorkoutTarget) {
    result.push({ id: 'week-goal', tone: 'praise', title: '今週の目標を達成', body: `今週 ${count} 回トレーニングしました` })
  }
  const streak = currentStreak(activeDateKeys(finished(input)), toDateKey(input.now))
  if (streak >= 3) result.push({ id: 'streak', tone: 'praise', title: `${streak}日連続`,
    body: 'いい調子です。疲れを感じたら回復の日を入れましょう' })
  return result
}

function weightEta(input: CoachInput): Advice[] {
  const target = input.settings.targetWeightKg
  const window = weightWindow(input)
  if (target === undefined || !window || Math.abs(window.change) < 0.2 ||
    (window.last.weightKg - target) * window.change >= 0) return []
  const weeks = Math.ceil(Math.abs(window.last.weightKg - target) / (Math.abs(window.change) / (window.days / 7)))
  return weeks > 52 ? [] : [{ id: 'weight-eta', tone: 'praise', title: '体重は順調です',
    body: `このペースなら、あと約 ${weeks} 週間で目標に届きます` }]
}

export function buildAdvice(input: CoachInput): Advice[] {
  const weights = [...weightPace(input), ...weightAway(input)]
  const tail = [...weightLog(input)]
  if (!finished(input).length) return [...startAndGap(input), ...weights, ...tail, ...weightEta(input)]
  return [...startAndGap(input), ...weights, ...targetAdvice(input, 'raise'), ...targetAdvice(input, 'lower'),
    ...balanceAdvice(input), ...cardioAdvice(input), ...tail, ...workoutPraise(input), ...weightEta(input)]
}

function aboutSection(input: CoachInput): string[] {
  const lines: string[] = []
  lines.push('- 器具:自重、ゴムチューブ、ルームランナー')
  if (input.settings.heightCm !== undefined) lines.push(`- 身長:${input.settings.heightCm} cm`)
  const latest = logs(input).at(-1)
  if (latest) {
    const [, month, day] = latest.date.split('-').map(Number)
    lines.push(`- 体重:${latest.weightKg.toFixed(1)} kg(${month}/${day} 時点)`)
  }
  const { targetWeightKg, targetDate, weeklyWorkoutTarget, weeklyCardioKmTarget } = input.settings
  if (targetWeightKg !== undefined) {
    lines.push(`- 目標体重:${targetWeightKg.toFixed(1)} kg${targetDate ? `(期限 ${targetDate})` : ''}`)
  }
  const goals = []
  if (weeklyWorkoutTarget !== undefined) goals.push(`トレーニング ${weeklyWorkoutTarget} 回`)
  if (weeklyCardioKmTarget !== undefined) goals.push(`有酸素 ${km(weeklyCardioKmTarget)} km`)
  if (goals.length) lines.push(`- 週の目標:${goals.join('、')}`)
  return lines
}

function planSection(input: CoachInput): string[] {
  if (!input.schedule.length) return []
  return [...'月火水木金土日'].map((day, index) => {
    const entry = input.schedule.find((s) => s.weekday === index)
    const routine = input.routines.find((r) => r.id === entry?.routineId)
    if (!routine) return `- ${day}:休み`
    const items = routine.items.flatMap((item) => {
      const exercise = input.exercises.find((e) => e.id === item.exerciseId)
      return exercise ? [`${exercise.name} ${formatTarget(exercise.type, item)}`] : []
    })
    return `- ${day}:${routine.name}${items.length ? `… ${items.join('、')}` : ''}`
  })
}

function historySection(input: CoachInput): string[] {
  const workouts = recent(input, 14).sort((a, b) => b.startedAt - a.startedAt)
  if (!workouts.length) return ['- 記録なし']
  return workouts.map((workout) => {
    const routine = input.routines.find((r) => r.id === workout.routineId)
    const sets = input.sets.filter((s) => s.workoutId === workout.id).sort((a, b) => a.order - b.order)
    const ids = [...new Set(sets.map((s) => s.exerciseId))]
    const items = ids.flatMap((id) => {
      const exercise = input.exercises.find((e) => e.id === id)
      return exercise ? [`${exercise.name} ${sets.filter((s) => s.exerciseId === id)
        .map((s) => formatSet(exercise.type, s)).join('・')}`] : []
    })
    const name = routine ? ` ${routine.name}` : ''
    const details = items.length ? `:${items.join('\u3001')}` : ''
    return `- ${formatDate(workout.startedAt)}${name}${details}`
  })
}

function statusSection(input: CoachInput): string[] {
  const lines: string[] = []
  const workouts = finished(input)
  if (workouts.length) {
    const streak = currentStreak(activeDateKeys(workouts), toDateKey(input.now))
    lines.push(`- 連続日数:${streak} 日`)
    const parts = partBalance(input.exercises, workouts, input.sets, input.now)
    lines.push(`- 直近4週間の部位別セット数:${parts.map((p) => `${p.label} ${p.sets}`).join('、')}`)
  }
  const series = logs(input, 28)
  if (series.length >= 2) lines.push(`- 体重の変化(直近4週間):${signedKg(series.at(-1)!.weightKg - series[0].weightKg)} kg`)
  return lines
}

export function buildConsultText(input: CoachInput): string {
  const sections = ['トレーニングの相談です。以下の状況をふまえて、改善点と来週のおすすめを教えてください。']
  const add = (title: string, lines: string[]) => {
    if (lines.length) sections.push(`【${title}】\n${lines.join('\n')}`)
  }
  add('わたしについて', aboutSection(input))
  add('いまのプラン', planSection(input))
  add('直近2週間の記録', historySection(input))
  add('最近の様子', statusSection(input))
  add('アプリからの助言', buildAdvice(input).map((a) => `- ${a.title}:${a.body}`))
  sections.push('【相談したいこと】\n(ここに書き足してください)')
  return sections.join('\n\n')
}
