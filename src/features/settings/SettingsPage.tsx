import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { exportData, importData } from '../../data/backup'
import { getSettings, setSetting, validateSetting } from '../../data/settings'
import { toDateKey } from '../../domain/calc'
import type { Settings } from '../../domain/types'
import Button from '../../ui/Button'
import ConfirmDialog from '../../ui/ConfirmDialog'
import NumberField from '../../ui/NumberField'
import SectionHeading from '../../ui/SectionHeading'

type Key = 'heightCm' | 'targetWeightKg' | 'weeklyWorkoutTarget' | 'weeklyCardioKmTarget'

const labels: Record<Key, string> = {
  heightCm: '身長 (cm)',
  targetWeightKg: '目標体重 (kg)',
  weeklyWorkoutTarget: '週のトレーニング回数',
  weeklyCardioKmTarget: '週の有酸素距離 (km)'
}

const keys = Object.keys(labels) as Key[]

export default function SettingsPage() {
  const settings = useLiveQuery(() => getSettings(), [])
  const [values, setValues] = useState<Record<Key, string>>({
    heightCm: '',
    targetWeightKg: '',
    weeklyWorkoutTarget: '',
    weeklyCardioKmTarget: ''
  })
  const [date, setDate] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const input = useRef<HTMLInputElement>(null)
  if (settings && !loaded) {
    setValues({
      heightCm: settings.heightCm?.toString() ?? '',
      targetWeightKg: settings.targetWeightKg?.toString() ?? '',
      weeklyWorkoutTarget: settings.weeklyWorkoutTarget?.toString() ?? '',
      weeklyCardioKmTarget: settings.weeklyCardioKmTarget?.toString() ?? ''
    })
    setDate(settings.targetDate ?? '')
    setLoaded(true)
  }
  async function save() {
    try {
      const parsed = Object.fromEntries(keys.map(k => [k, values[k].trim() === '' ? undefined :
        Number(values[k])])) as Pick<Settings, Key>
      for (const k of keys) {
        const v = parsed[k]
        if (v !== undefined) {
          const err = validateSetting(k, v)
          if (err) throw new Error(err)
        }
      }
      if (date) {
        const err = validateSetting('targetDate', date)
        if (err) throw new Error(err)
      }
      for (const k of keys) await setSetting(k, parsed[k])
      await setSetting('targetDate', date || undefined)
      setError('')
      setStatus('保存しました')
    } catch (e) {
      setStatus('')
      setError(e instanceof Error ? e.message : String(e))
    }
  }
  async function restore() {
    if (!file) return
    try {
      const text = typeof file.text === 'function' ? await file.text() : await new Promise<string>((resolve,
        reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsText(file)
      })
      await importData(text)
      setLoaded(false)
      setError('')
      setStatus('インポートしました')
    } catch (e) {
      setStatus('')
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setFile(null)
      if (input.current) input.current.value = ''
    }
  }
  return <div className="space-y-4">
    <h1 className="text-xl font-bold">設定</h1>
    {error && <p role="alert" className="text-rose-400">
      {error}
    </p>}
    {status && <p role="status">
      {status}
    </p>}
    {loaded && <section className="space-y-2 rounded-xl bg-slate-800 p-4">
      <SectionHeading>プロフィールと目標</SectionHeading>
      {keys.map(k => <NumberField key={k} label={labels[k]} value={values[k]} onChange={v => setValues(old => ({
        ...old,
        [k]: v
      }))} />)}
      <label className="block">
        達成期限
        <input type="date" className="block min-h-11 w-full rounded bg-slate-700" value={date} onChange={e =>
          setDate(e.target.value)} />
      </label>
      <Button onClick={() => void save()}>保存</Button>
    </section>}
    <section className="space-y-2 rounded-xl bg-slate-800 p-4">
      <SectionHeading>レストタイマー</SectionHeading>
      <div className="flex flex-wrap gap-2">
        {[30, 60, 90, 120].map(n => <Button key={n} variant="secondary" aria-pressed={settings?.restTimerSec ===
          n} onClick={() => void setSetting('restTimerSec', n).catch(e => setError(e.message))}>
          {n}
          秒
        </Button>)}
      </div>
    </section>
    <section className="space-y-2 rounded-xl bg-slate-800 p-4">
      <SectionHeading>バックアップ</SectionHeading>
      <Button onClick={() => void exportData().then(data => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {
          type: 'application/json'
        }))
        const a = document.createElement('a')
        a.href = url
        a.download = `training-backup-${toDateKey(new Date())}.json`
        a.click()
        URL.revokeObjectURL(url)
      }).catch(e => setError(e.message))}>エクスポート</Button>
      <label className="block">
        <span className="mb-2 block text-sm font-bold text-slate-400">インポート</span>
        <input ref={input} type="file" accept="application/json" aria-label="バックアップファイル"
          className="block min-h-11 w-full text-sm text-slate-300 file:mr-3 file:min-h-11 file:rounded-lg
            file:border file:border-slate-500 file:bg-slate-700 file:px-4 file:font-medium file:text-white"
          onChange={e => setFile(e.target.files?.[0] ?? null)} />
      </label>
    </section>
    <ConfirmDialog open={file !== null} title="インポート" message="現在のデータはすべて置き換えられます" confirmLabel="置き換える"
      onCancel={() => {
      setFile(null)
      if (input.current) input.current.value = ''
    }} onConfirm={() => void restore()} />
  </div>
}
