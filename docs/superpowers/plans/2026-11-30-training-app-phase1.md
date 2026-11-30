# トレーニングアプリ第1弾(記録+履歴+目標)Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 自宅トレーニング(自重・チューブ・ルームランナー)と体重をスマホで記録し、履歴と目標への進捗を確認できるオフライン PWA を作る。

**Architecture:** React + Vite の静的 PWA。データは端末内 IndexedDB(Dexie)のみ。`domain/`(純粋関数)→ `data/`(リポジトリ関数)→ `features/`(画面)の一方向依存で、画面は Dexie を直接呼ばない。

**Tech Stack:** React, Vite, TypeScript, Tailwind CSS (v4, `@tailwindcss/vite`), React Router (HashRouter), Dexie + dexie-react-hooks, vite-plugin-pwa, Vitest + @testing-library/react + fake-indexeddb + jsdom

**仕様書:** `docs/superpowers/specs/2026-11-30-training-app-design.md`(先に必ず読むこと)

## Global Constraints

- 作業ディレクトリは `training-app`(git リポジトリ、ブランチ `main`)
- 画面の文言はすべて日本語
- スマホ縦持ち(幅 360〜430px)を基準にレイアウトする。タップ対象は高さ 44px 以上
- `features/` と `ui/` から `src/db/` を import しない。データアクセスは必ず `src/data/` の関数経由
- ID は `crypto.randomUUID()`、時刻は epoch ミリ秒、日付キーは端末ローカルの `YYYY-MM-DD`
- 週は月曜始まり。週次進捗は終了済み(`endedAt !== null`)のワークアウトだけを数える
- 入力検証:回数は1以上の整数、距離・時間は0より大きい数、体重は20〜300 kg、身長は100〜250 cm、週の目標は0より大きい数
- 種目は削除せず `archived` にする。種目の `type` は作成後に変更不可
- Vite の `base` は `'./'`、ルーターは HashRouter(GitHub Pages のサブパスで動かすため)
- 第1弾に含めない:グラフ、自己ベスト、週間プラン、AI、クラウド同期、ログイン、食事管理、体重以外の身体計測
- 各タスクの最後に `npm test` と `npm run build` が通ることを確認してからコミットする
- GitHub へのリポジトリ作成・push・Pages 公開は**このプランの範囲外**(利用者の確認が必要なため、別途行う)

## File Structure

```
index.html
vite.config.ts            Vite + Tailwind + PWA + Vitest 設定
src/
  main.tsx                エントリ。ensureSeeded() を呼んでから描画
  App.tsx                 HashRouter とルート定義、下部タブ
  index.css               Tailwind 読み込み
  test/setup.ts           fake-indexeddb と jest-dom の読み込み
  test/resetDb.ts         テスト用 DB 初期化
  domain/
    types.ts              全エンティティの型
    validation.ts         入力検証と値の正規化
    calc.ts               前回記録、所要時間、週次進捗、BMI、目標差、日付
    format.ts             表示用の整形(秒→mm:ss など)
  db/
    db.ts                 Dexie スキーマ
    seed.ts               初期種目
  data/
    exercises.ts          種目リポジトリ
    workouts.ts           ワークアウト/セットのリポジトリ
    body.ts               体重リポジトリ
    settings.ts           設定リポジトリ
    backup.ts             エクスポート/インポート
  ui/                     Button, NumberField, ConfirmDialog, TabBar, Card
  features/
    home/HomePage.tsx
    session/SessionPage.tsx, ExercisePicker.tsx, SetForm.tsx, RestTimer.tsx
    history/HistoryPage.tsx, WorkoutDetailPage.tsx
    exercises/ExercisesPage.tsx
    body/BodyPage.tsx, WeightEntry.tsx
    settings/SettingsPage.tsx
```

---

### Task 1: プロジェクトの土台

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html`, `.gitignore`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/test/setup.ts`, `src/App.test.tsx`

**Interfaces:**
- Produces: `npm test`(Vitest を1回実行)、`npm run build`、`npm run dev`

- [ ] **Step 1: 雛形を作る**

既存の `docs/` と `.git` を残したまま、一時フォルダに雛形を作って中身を移す。

```bash
cd ..
npm create vite@latest training-app-tmp -- --template react-ts
cp -r training-app-tmp/. training-app/
rm -rf training-app-tmp
cd training-app
npm install
npm install react-router-dom dexie dexie-react-hooks
npm install -D tailwindcss @tailwindcss/vite vite-plugin-pwa vitest jsdom fake-indexeddb @testing-library/react @testing-library/user-event @testing-library/jest-dom
```

`vite-plugin-pwa` が最新 Vite と peer 依存で衝突した場合は、`vite-plugin-pwa` が対応している最新のメジャーバージョンに Vite を下げる(`--force` や `--legacy-peer-deps` は使わない)。

- [ ] **Step 2: 設定ファイルを書く**

`vite.config.ts`:

```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'トレーニング記録',
        short_name: 'トレ記録',
        lang: 'ja',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#0f172a',
        theme_color: '#0f172a',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
})
```

`src/test/setup.ts`:

```ts
import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
```

`src/index.css`(雛形の内容を全部消してこれだけにする):

```css
@import "tailwindcss";
```

`package.json` の `scripts` に追加:`"test": "vitest run"`。`tsconfig.app.json` の `compilerOptions.types` に `"vitest/globals"` を追加。

雛形の `src/App.css`、`src/assets/`、`public/vite.svg` は削除する。`index.html` は `<html lang="ja">`、`<title>トレーニング記録</title>`、`<meta name="theme-color" content="#0f172a">` にする。

`public/icon-192.png` と `public/icon-512.png` を作る(濃紺 `#0f172a` の背景に白でダンベル風の単純な図形。ツールは問わないが、実際にその寸法の PNG であること)。

- [ ] **Step 3: 失敗するスモークテストを書く**

`src/App.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import App from './App'

test('ホームが表示される', async () => {
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'ホーム' })).toBeInTheDocument()
})
```

Run: `npm test` / Expected: FAIL(見出し「ホーム」がない)

- [ ] **Step 4: 最小の App を書く**

`src/App.tsx`:

```tsx
import { HashRouter, Route, Routes } from 'react-router-dom'

function HomePage() {
  return <h1 className="text-xl font-bold">ホーム</h1>
}

export default function App() {
  return (
    <HashRouter>
      <main className="mx-auto min-h-screen max-w-md bg-slate-900 p-4 text-slate-100">
        <Routes>
          <Route path="/" element={<HomePage />} />
        </Routes>
      </main>
    </HashRouter>
  )
}
```

`src/main.tsx` は雛形のまま(`index.css` を import して `<App />` を描画)。

- [ ] **Step 5: 確認してコミット**

Run: `npm test` → PASS、`npm run build` → 成功し `dist/manifest.webmanifest` と `dist/sw.js` ができる。

```bash
git add -A && git commit -m "chore: scaffold Vite React PWA with Tailwind and Vitest"
```

---

### Task 2: 型と入力検証

**Files:**
- Create: `src/domain/types.ts`, `src/domain/validation.ts`
- Test: `src/domain/validation.test.ts`

**Interfaces:**
- Produces: 下記の型すべて、`validateSetValues(type, values): string | null`、`normalizeSetValues(type, values): SetValues`、`validateWeightKg(n): string | null`、`validateHeightCm(n): string | null`、`validatePositive(n): string | null`(いずれも null が合格、文字列は日本語のエラーメッセージ)

- [ ] **Step 1: 型を書く**

`src/domain/types.ts`:

```ts
export type ExerciseCategory = 'bodyweight' | 'band' | 'cardio' | 'other'
export type ExerciseType = 'reps' | 'distance' | 'duration'

export interface Exercise {
  id: string
  name: string
  category: ExerciseCategory
  type: ExerciseType
  archived: boolean
}

export interface Workout {
  id: string
  startedAt: number
  endedAt: number | null
  note: string
}

export interface SetValues {
  reps?: number
  load?: string
  distanceKm?: number
  durationSec?: number
  speedKmh?: number
  inclinePct?: number
}

export interface SetRecord extends SetValues {
  id: string
  workoutId: string
  exerciseId: string
  order: number
}

export interface BodyLog {
  date: string
  weightKg: number
}

export interface Settings {
  heightCm?: number
  targetWeightKg?: number
  targetDate?: string
  weeklyWorkoutTarget?: number
  weeklyCardioKmTarget?: number
  restTimerSec: number
}

export const CATEGORY_LABELS: Record<ExerciseCategory, string> = {
  bodyweight: '自重',
  band: 'チューブ',
  cardio: '有酸素',
  other: 'その他',
}

export const TYPE_LABELS: Record<ExerciseType, string> = {
  reps: '回数',
  distance: '距離×時間',
  duration: '時間',
}
```

- [ ] **Step 2: 失敗するテストを書く**

`src/domain/validation.test.ts`:

```ts
import {
  normalizeSetValues,
  validateHeightCm,
  validatePositive,
  validateSetValues,
  validateWeightKg,
} from './validation'

describe('validateSetValues', () => {
  test('reps: 1以上の整数だけ通す', () => {
    expect(validateSetValues('reps', { reps: 10 })).toBeNull()
    expect(validateSetValues('reps', { reps: 10, load: '赤' })).toBeNull()
    expect(validateSetValues('reps', { reps: 0 })).not.toBeNull()
    expect(validateSetValues('reps', { reps: 1.5 })).not.toBeNull()
    expect(validateSetValues('reps', {})).not.toBeNull()
    expect(validateSetValues('reps', { reps: NaN })).not.toBeNull()
  })

  test('distance: 距離と時間の両方が0より大きい', () => {
    expect(validateSetValues('distance', { distanceKm: 3, durationSec: 1200 })).toBeNull()
    expect(validateSetValues('distance', { distanceKm: 3 })).not.toBeNull()
    expect(validateSetValues('distance', { distanceKm: 0, durationSec: 1200 })).not.toBeNull()
    expect(validateSetValues('distance', { distanceKm: 3, durationSec: 1200, speedKmh: -1 })).not.toBeNull()
    expect(validateSetValues('distance', { distanceKm: 3, durationSec: 1200, inclinePct: 0 })).toBeNull()
  })

  test('duration: 時間が0より大きい', () => {
    expect(validateSetValues('duration', { durationSec: 60 })).toBeNull()
    expect(validateSetValues('duration', { durationSec: 0 })).not.toBeNull()
    expect(validateSetValues('duration', {})).not.toBeNull()
  })
})

describe('normalizeSetValues', () => {
  test('タイプに関係ない項目と空の項目を落とす', () => {
    expect(normalizeSetValues('reps', { reps: 10, load: '  ', distanceKm: 3 })).toEqual({ reps: 10 })
    expect(normalizeSetValues('reps', { reps: 10, load: ' 赤 ' })).toEqual({ reps: 10, load: '赤' })
    expect(normalizeSetValues('distance', { distanceKm: 3, durationSec: 1200, reps: 5, speedKmh: 9 })).toEqual({
      distanceKm: 3,
      durationSec: 1200,
      speedKmh: 9,
    })
    expect(normalizeSetValues('duration', { durationSec: 60, reps: 5 })).toEqual({ durationSec: 60 })
  })
})

test('validateWeightKg: 20〜300', () => {
  expect(validateWeightKg(19.9)).not.toBeNull()
  expect(validateWeightKg(20)).toBeNull()
  expect(validateWeightKg(300)).toBeNull()
  expect(validateWeightKg(300.1)).not.toBeNull()
  expect(validateWeightKg(NaN)).not.toBeNull()
})

test('validateHeightCm: 100〜250', () => {
  expect(validateHeightCm(99)).not.toBeNull()
  expect(validateHeightCm(100)).toBeNull()
  expect(validateHeightCm(250)).toBeNull()
  expect(validateHeightCm(251)).not.toBeNull()
})

test('validatePositive: 0より大きい有限の数', () => {
  expect(validatePositive(0.1)).toBeNull()
  expect(validatePositive(0)).not.toBeNull()
  expect(validatePositive(Infinity)).not.toBeNull()
})
```

Run: `npm test` / Expected: FAIL(`./validation` がない)

- [ ] **Step 3: 実装する**

`src/domain/validation.ts`:

```ts
import type { ExerciseType, SetValues } from './types'

const isPositive = (n: number | undefined): n is number =>
  typeof n === 'number' && Number.isFinite(n) && n > 0

export function validatePositive(n: number): string | null {
  return isPositive(n) ? null : '0より大きい数を入力してください'
}

export function validateWeightKg(n: number): string | null {
  return Number.isFinite(n) && n >= 20 && n <= 300 ? null : '体重は20〜300 kgで入力してください'
}

export function validateHeightCm(n: number): string | null {
  return Number.isFinite(n) && n >= 100 && n <= 250 ? null : '身長は100〜250 cmで入力してください'
}

export function validateSetValues(type: ExerciseType, v: SetValues): string | null {
  if (type === 'reps') {
    return isPositive(v.reps) && Number.isInteger(v.reps) ? null : '回数は1以上の整数で入力してください'
  }
  if (type === 'distance') {
    if (!isPositive(v.distanceKm)) return '距離は0より大きい数で入力してください'
    if (!isPositive(v.durationSec)) return '時間は0より大きい数で入力してください'
    if (v.speedKmh !== undefined && !isPositive(v.speedKmh)) return '速度は0より大きい数で入力してください'
    if (v.inclinePct !== undefined && !(Number.isFinite(v.inclinePct) && v.inclinePct >= 0)) {
      return '傾斜は0以上の数で入力してください'
    }
    return null
  }
  return isPositive(v.durationSec) ? null : '時間は0より大きい数で入力してください'
}

export function normalizeSetValues(type: ExerciseType, v: SetValues): SetValues {
  if (type === 'reps') {
    const load = v.load?.trim()
    return load ? { reps: v.reps, load } : { reps: v.reps }
  }
  if (type === 'distance') {
    const out: SetValues = { distanceKm: v.distanceKm, durationSec: v.durationSec }
    if (v.speedKmh !== undefined) out.speedKmh = v.speedKmh
    if (v.inclinePct !== undefined) out.inclinePct = v.inclinePct
    return out
  }
  return { durationSec: v.durationSec }
}
```

- [ ] **Step 4: 確認してコミット**

Run: `npm test` → PASS

```bash
git add -A && git commit -m "feat: add domain types and input validation"
```

---

### Task 3: 計算ロジック

**Files:**
- Create: `src/domain/calc.ts`, `src/domain/format.ts`
- Test: `src/domain/calc.test.ts`, `src/domain/format.test.ts`

**Interfaces:**
- Consumes: Task 2 の型
- Produces:
  - `previousSets(exerciseId: string, currentWorkoutId: string | null, workouts: Workout[], sets: SetRecord[]): SetRecord[]`
  - `workoutDurationSec(w: Workout): number | null`
  - `startOfWeek(now: Date): Date`
  - `weeklyProgress(workouts: Workout[], sets: SetRecord[], now: Date): { workoutCount: number; cardioKm: number }`
  - `bmi(weightKg: number, heightCm: number): number`
  - `weightToGo(currentKg: number, targetKg: number): number`
  - `toDateKey(d: Date): string`
  - `daysUntil(targetDate: string, today: string): number`
  - `formatDuration(sec: number): string`、`formatDate(epochMs: number): string`、`formatSet(type: ExerciseType, s: SetValues): string`

- [ ] **Step 1: 失敗するテストを書く**

`src/domain/calc.test.ts`:

```ts
import {
  bmi,
  daysUntil,
  previousSets,
  startOfWeek,
  toDateKey,
  weeklyProgress,
  weightToGo,
  workoutDurationSec,
} from './calc'
import type { SetRecord, Workout } from './types'

const at = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h).getTime()
const workout = (id: string, startedAt: number, ended = true): Workout => ({
  id,
  startedAt,
  endedAt: ended ? startedAt + 30 * 60 * 1000 : null,
  note: '',
})
const set = (id: string, workoutId: string, exerciseId: string, order: number, extra: Partial<SetRecord> = {}): SetRecord => ({
  id,
  workoutId,
  exerciseId,
  order,
  ...extra,
})

describe('previousSets', () => {
  const workouts = [
    workout('old', at(2026, 11, 20)),
    workout('recent', at(2026, 11, 25)),
    workout('other', at(2026, 11, 27)),
    workout('current', at(2026, 11, 30), false),
  ]
  const sets = [
    set('a', 'old', 'pushup', 1, { reps: 8 }),
    set('c', 'recent', 'pushup', 2, { reps: 11 }),
    set('b', 'recent', 'pushup', 1, { reps: 12 }),
    set('d', 'other', 'squat', 1, { reps: 20 }),
    set('e', 'current', 'pushup', 1, { reps: 13 }),
  ]

  test('その種目を含む直近の終了済みワークアウトのセットを順番どおり返す', () => {
    expect(previousSets('pushup', 'current', workouts, sets).map((s) => s.id)).toEqual(['b', 'c'])
  })

  test('現在のワークアウトと記録中のワークアウトは対象外', () => {
    expect(previousSets('pushup', null, workouts, sets).map((s) => s.id)).toEqual(['b', 'c'])
  })

  test('記録がなければ空配列', () => {
    expect(previousSets('plank', 'current', workouts, sets)).toEqual([])
  })
})

test('workoutDurationSec', () => {
  expect(workoutDurationSec({ id: 'w', startedAt: 1000, endedAt: 61000, note: '' })).toBe(60)
  expect(workoutDurationSec({ id: 'w', startedAt: 1000, endedAt: null, note: '' })).toBeNull()
})

describe('startOfWeek', () => {
  test('水曜なら同じ週の月曜0時', () => {
    expect(startOfWeek(new Date(2026, 11, 2, 12)).getTime()).toBe(at(2026, 11, 30))
  })
  test('日曜なら6日前の月曜0時', () => {
    expect(startOfWeek(new Date(2026, 11, 6, 23)).getTime()).toBe(at(2026, 11, 30))
  })
  test('月曜0時ちょうどはその日', () => {
    expect(startOfWeek(new Date(2026, 10, 30, 0)).getTime()).toBe(at(2026, 11, 30))
  })
})

test('weeklyProgress: 月曜始まりで終了済みだけを数える', () => {
  const workouts = [
    workout('lastWeek', at(2026, 11, 29, 23)),
    workout('monday', at(2026, 11, 30, 0)),
    workout('active', at(2026, 12, 1), false),
    workout('wednesday', at(2026, 12, 2, 8)),
    workout('nextWeek', at(2026, 12, 7, 0)),
  ]
  const sets = [
    set('1', 'lastWeek', 'run', 1, { distanceKm: 5, durationSec: 1800 }),
    set('2', 'monday', 'run', 1, { distanceKm: 2.5, durationSec: 900 }),
    set('3', 'active', 'run', 1, { distanceKm: 9, durationSec: 3600 }),
    set('4', 'wednesday', 'run', 1, { distanceKm: 1.7, durationSec: 600 }),
    set('5', 'wednesday', 'pushup', 2, { reps: 10 }),
    set('6', 'nextWeek', 'run', 1, { distanceKm: 3, durationSec: 1200 }),
  ]
  const result = weeklyProgress(workouts, sets, new Date(2026, 11, 2, 12))
  expect(result.workoutCount).toBe(2)
  expect(result.cardioKm).toBeCloseTo(4.2, 5)
})

test('bmi は小数1桁', () => {
  expect(bmi(70, 175)).toBe(22.9)
})

test('weightToGo は現在−目標を小数1桁で返す', () => {
  expect(weightToGo(72.4, 70)).toBe(2.4)
  expect(weightToGo(70, 70)).toBe(0)
  expect(weightToGo(58, 60)).toBe(-2)
})

test('toDateKey は端末ローカルの YYYY-MM-DD', () => {
  expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
})

test('daysUntil', () => {
  expect(daysUntil('2026-12-31', '2026-11-30')).toBe(31)
  expect(daysUntil('2026-11-30', '2026-11-30')).toBe(0)
  expect(daysUntil('2026-11-29', '2026-11-30')).toBe(-1)
})
```

`src/domain/format.test.ts`:

```ts
import { formatDuration, formatSet } from './format'

test('formatDuration', () => {
  expect(formatDuration(65)).toBe('1:05')
  expect(formatDuration(3600)).toBe('1:00:00')
  expect(formatDuration(0)).toBe('0:00')
})

test('formatSet', () => {
  expect(formatSet('reps', { reps: 12 })).toBe('12回')
  expect(formatSet('reps', { reps: 12, load: '赤' })).toBe('12回(赤)')
  expect(formatSet('distance', { distanceKm: 3, durationSec: 1200 })).toBe('3 km / 20:00')
  expect(formatSet('distance', { distanceKm: 3, durationSec: 1200, speedKmh: 9, inclinePct: 2 })).toBe(
    '3 km / 20:00(9 km/h・傾斜2%)',
  )
  expect(formatSet('duration', { durationSec: 90 })).toBe('1:30')
})
```

Run: `npm test` / Expected: FAIL(モジュールがない)

- [ ] **Step 2: 実装する**

`src/domain/calc.ts`:

```ts
import type { SetRecord, Workout } from './types'

const round = (n: number, digits: number) => {
  const f = 10 ** digits
  return Math.round(n * f) / f
}

export function previousSets(
  exerciseId: string,
  currentWorkoutId: string | null,
  workouts: Workout[],
  sets: SetRecord[],
): SetRecord[] {
  const candidates = workouts
    .filter((w) => w.id !== currentWorkoutId && w.endedAt !== null)
    .sort((a, b) => b.startedAt - a.startedAt)
  for (const w of candidates) {
    const found = sets
      .filter((s) => s.workoutId === w.id && s.exerciseId === exerciseId)
      .sort((a, b) => a.order - b.order)
    if (found.length > 0) return found
  }
  return []
}

export function workoutDurationSec(w: Workout): number | null {
  return w.endedAt === null ? null : Math.round((w.endedAt - w.startedAt) / 1000)
}

export function startOfWeek(now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return d
}

export function weeklyProgress(
  workouts: Workout[],
  sets: SetRecord[],
  now: Date,
): { workoutCount: number; cardioKm: number } {
  const start = startOfWeek(now)
  const end = new Date(start)
  end.setDate(end.getDate() + 7)
  const ids = new Set(
    workouts
      .filter((w) => w.endedAt !== null && w.startedAt >= start.getTime() && w.startedAt < end.getTime())
      .map((w) => w.id),
  )
  const cardioKm = sets
    .filter((s) => ids.has(s.workoutId))
    .reduce((sum, s) => sum + (s.distanceKm ?? 0), 0)
  return { workoutCount: ids.size, cardioKm: round(cardioKm, 2) }
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100
  return round(weightKg / (m * m), 1)
}

export function weightToGo(currentKg: number, targetKg: number): number {
  return round(currentKg - targetKg, 1)
}

export function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function daysUntil(targetDate: string, today: string): number {
  const toUtc = (key: string) => {
    const [y, m, d] = key.split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((toUtc(targetDate) - toUtc(today)) / 86_400_000)
}
```

`src/domain/format.ts`:

```ts
import type { ExerciseType, SetValues } from './types'

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const rest = String(s % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${rest}` : `${m}:${rest}`
}

export function formatDate(epochMs: number): string {
  const d = new Date(epochMs)
  const week = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()]
  return `${d.getMonth() + 1}/${d.getDate()}(${week})`
}

export function formatSet(type: ExerciseType, s: SetValues): string {
  if (type === 'reps') {
    return s.load ? `${s.reps}回(${s.load})` : `${s.reps}回`
  }
  if (type === 'distance') {
    const base = `${s.distanceKm} km / ${formatDuration(s.durationSec ?? 0)}`
    const extras: string[] = []
    if (s.speedKmh !== undefined) extras.push(`${s.speedKmh} km/h`)
    if (s.inclinePct !== undefined) extras.push(`傾斜${s.inclinePct}%`)
    return extras.length > 0 ? `${base}(${extras.join('・')})` : base
  }
  return formatDuration(s.durationSec ?? 0)
}
```

- [ ] **Step 3: 確認してコミット**

Run: `npm test` → PASS

```bash
git add -A && git commit -m "feat: add progress, goal and formatting calculations"
```

---

### Task 4: DB スキーマと種目リポジトリ

**Files:**
- Create: `src/db/db.ts`, `src/db/seed.ts`, `src/data/exercises.ts`, `src/test/resetDb.ts`
- Test: `src/data/exercises.test.ts`

**Interfaces:**
- Produces:
  - `db`(`AppDB` のシングルトン。テーブル `exercises`, `workouts`, `sets`, `bodyLogs`, `settings`)
  - `resetDb(): Promise<void>`(テスト専用)
  - `ensureSeeded(): Promise<void>`
  - `listExercises(opts?: { includeArchived?: boolean }): Promise<Exercise[]>`(カテゴリ順→名前順)
  - `addExercise(input: { name: string; category: ExerciseCategory; type: ExerciseType }): Promise<Exercise>`
  - `renameExercise(id: string, name: string): Promise<void>`
  - `setExerciseArchived(id: string, archived: boolean): Promise<void>`

- [ ] **Step 1: スキーマとテスト補助を書く**

`src/db/db.ts`:

```ts
import Dexie, { type Table } from 'dexie'
import type { BodyLog, Exercise, SetRecord, Workout } from '../domain/types'

export interface SettingRow {
  key: string
  value: unknown
}

export class AppDB extends Dexie {
  exercises!: Table<Exercise, string>
  workouts!: Table<Workout, string>
  sets!: Table<SetRecord, string>
  bodyLogs!: Table<BodyLog, string>
  settings!: Table<SettingRow, string>

  constructor() {
    super('training-app')
    this.version(1).stores({
      exercises: 'id',
      workouts: 'id, startedAt',
      sets: 'id, workoutId, exerciseId',
      bodyLogs: 'date',
      settings: 'key',
    })
  }
}

export const db = new AppDB()
```

`src/test/resetDb.ts`:

```ts
import { db } from '../db/db'

export async function resetDb(): Promise<void> {
  await db.delete()
  await db.open()
}
```

- [ ] **Step 2: 失敗するテストを書く**

`src/data/exercises.test.ts`:

```ts
import { ensureSeeded } from '../db/seed'
import { resetDb } from '../test/resetDb'
import { addExercise, listExercises, renameExercise, setExerciseArchived } from './exercises'

beforeEach(resetDb)

test('初期種目は14件で、2回呼んでも増えない', async () => {
  await ensureSeeded()
  await ensureSeeded()
  const all = await listExercises()
  expect(all).toHaveLength(14)
  expect(all.find((e) => e.name === 'プランク')).toMatchObject({ category: 'bodyweight', type: 'duration' })
  expect(all.find((e) => e.name === 'チューブロウ')).toMatchObject({ category: 'band', type: 'reps' })
  expect(all.find((e) => e.name === 'ルームランナー(ラン)')).toMatchObject({ category: 'cardio', type: 'distance' })
})

test('追加・名前変更ができ、名前は前後の空白を除く', async () => {
  const created = await addExercise({ name: ' 懸垂 ', category: 'bodyweight', type: 'reps' })
  expect(created).toMatchObject({ name: '懸垂', archived: false })
  await renameExercise(created.id, 'チンニング')
  expect((await listExercises())[0].name).toBe('チンニング')
})

test('空の名前は拒否する', async () => {
  await expect(addExercise({ name: '  ', category: 'other', type: 'reps' })).rejects.toThrow()
  const created = await addExercise({ name: '懸垂', category: 'bodyweight', type: 'reps' })
  await expect(renameExercise(created.id, '')).rejects.toThrow()
})

test('アーカイブした種目は既定で一覧に出ず、指定すれば出る。復元もできる', async () => {
  const created = await addExercise({ name: '懸垂', category: 'bodyweight', type: 'reps' })
  await setExerciseArchived(created.id, true)
  expect(await listExercises()).toHaveLength(0)
  expect(await listExercises({ includeArchived: true })).toHaveLength(1)
  await setExerciseArchived(created.id, false)
  expect(await listExercises()).toHaveLength(1)
})
```

Run: `npm test` / Expected: FAIL

- [ ] **Step 3: 実装する**

`src/db/seed.ts`:

```ts
import type { Exercise, ExerciseCategory, ExerciseType } from '../domain/types'
import { db } from './db'

const SEED: Array<[string, ExerciseCategory, ExerciseType]> = [
  ['腕立て伏せ', 'bodyweight', 'reps'],
  ['スクワット', 'bodyweight', 'reps'],
  ['ランジ', 'bodyweight', 'reps'],
  ['腹筋(クランチ)', 'bodyweight', 'reps'],
  ['バックエクステンション', 'bodyweight', 'reps'],
  ['プランク', 'bodyweight', 'duration'],
  ['ストレッチ', 'bodyweight', 'duration'],
  ['チューブロウ', 'band', 'reps'],
  ['チューブチェストプレス', 'band', 'reps'],
  ['チューブショルダープレス', 'band', 'reps'],
  ['チューブカール', 'band', 'reps'],
  ['チューブスクワット', 'band', 'reps'],
  ['ルームランナー(ラン)', 'cardio', 'distance'],
  ['ルームランナー(ウォーク)', 'cardio', 'distance'],
]

export async function ensureSeeded(): Promise<void> {
  await db.transaction('rw', db.exercises, async () => {
    if ((await db.exercises.count()) > 0) return
    const rows: Exercise[] = SEED.map(([name, category, type]) => ({
      id: crypto.randomUUID(),
      name,
      category,
      type,
      archived: false,
    }))
    await db.exercises.bulkAdd(rows)
  })
}
```

`src/data/exercises.ts`:

```ts
import { db } from '../db/db'
import type { Exercise, ExerciseCategory, ExerciseType } from '../domain/types'

const CATEGORY_ORDER: ExerciseCategory[] = ['bodyweight', 'band', 'cardio', 'other']

function requireName(name: string): string {
  const trimmed = name.trim()
  if (!trimmed) throw new Error('種目名を入力してください')
  return trimmed
}

export async function listExercises(opts: { includeArchived?: boolean } = {}): Promise<Exercise[]> {
  const all = await db.exercises.toArray()
  return all
    .filter((e) => opts.includeArchived || !e.archived)
    .sort(
      (a, b) =>
        CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category) || a.name.localeCompare(b.name, 'ja'),
    )
}

export async function addExercise(input: {
  name: string
  category: ExerciseCategory
  type: ExerciseType
}): Promise<Exercise> {
  const exercise: Exercise = {
    id: crypto.randomUUID(),
    name: requireName(input.name),
    category: input.category,
    type: input.type,
    archived: false,
  }
  await db.exercises.add(exercise)
  return exercise
}

export async function renameExercise(id: string, name: string): Promise<void> {
  await db.exercises.update(id, { name: requireName(name) })
}

export async function setExerciseArchived(id: string, archived: boolean): Promise<void> {
  await db.exercises.update(id, { archived })
}
```

- [ ] **Step 4: 確認してコミット**

Run: `npm test` → PASS

```bash
git add -A && git commit -m "feat: add Dexie schema, seed exercises and exercise repository"
```

---

### Task 5: ワークアウトとセットのリポジトリ

**Files:**
- Create: `src/data/workouts.ts`
- Test: `src/data/workouts.test.ts`

**Interfaces:**
- Consumes: `db`、`validateSetValues`、`normalizeSetValues`、`previousSets`
- Produces:
  - `getActiveWorkout(): Promise<Workout | undefined>`
  - `startWorkout(now?: number): Promise<Workout>`(記録中があればそれを返す)
  - `finishWorkout(id: string, now?: number): Promise<boolean>`(セット0件なら削除して false)
  - `listFinishedWorkouts(): Promise<Workout[]>`(新しい順)
  - `getWorkout(id: string): Promise<Workout | undefined>`
  - `updateWorkoutNote(id: string, note: string): Promise<void>`
  - `deleteWorkout(id: string): Promise<void>`(セットも削除)
  - `listSets(workoutId: string): Promise<SetRecord[]>`(order 順)
  - `listAllSets(): Promise<SetRecord[]>`
  - `addSet(workoutId: string, exerciseId: string, values: SetValues): Promise<SetRecord>`
  - `updateSet(id: string, values: SetValues): Promise<void>`
  - `deleteSet(id: string): Promise<void>`
  - `getPreviousSets(exerciseId: string, currentWorkoutId: string | null): Promise<SetRecord[]>`

- [ ] **Step 1: 失敗するテストを書く**

`src/data/workouts.test.ts`:

```ts
import { resetDb } from '../test/resetDb'
import { addExercise, setExerciseArchived } from './exercises'
import {
  addSet,
  deleteSet,
  deleteWorkout,
  finishWorkout,
  getActiveWorkout,
  getPreviousSets,
  getWorkout,
  listAllSets,
  listFinishedWorkouts,
  listSets,
  startWorkout,
  updateSet,
  updateWorkoutNote,
} from './workouts'

beforeEach(resetDb)

const pushup = () => addExercise({ name: '腕立て伏せ', category: 'bodyweight', type: 'reps' })
const run = () => addExercise({ name: 'ラン', category: 'cardio', type: 'distance' })

test('開始すると記録中になり、もう一度開始しても同じものが返る', async () => {
  const first = await startWorkout(1000)
  const second = await startWorkout(2000)
  expect(second.id).toBe(first.id)
  expect((await getActiveWorkout())?.id).toBe(first.id)
  expect(await listFinishedWorkouts()).toHaveLength(0)
})

test('セットを追加すると順番が振られ、タイプに合う値だけ保存される', async () => {
  const ex = await pushup()
  const w = await startWorkout(1000)
  const a = await addSet(w.id, ex.id, { reps: 10, load: '赤', distanceKm: 5 })
  const b = await addSet(w.id, ex.id, { reps: 8 })
  expect(a.order).toBe(1)
  expect(b.order).toBe(2)
  expect(a).not.toHaveProperty('distanceKm')
  expect((await listSets(w.id)).map((s) => s.reps)).toEqual([10, 8])
})

test('不正な値のセットは保存されない', async () => {
  const ex = await run()
  const w = await startWorkout(1000)
  await expect(addSet(w.id, ex.id, { distanceKm: 3 })).rejects.toThrow()
  const ok = await addSet(w.id, ex.id, { distanceKm: 3, durationSec: 1200 })
  await expect(updateSet(ok.id, { distanceKm: 0, durationSec: 1200 })).rejects.toThrow()
  expect(await listSets(w.id)).toHaveLength(1)
  expect((await listSets(w.id))[0].distanceKm).toBe(3)
})

test('セットの更新と削除', async () => {
  const ex = await pushup()
  const w = await startWorkout(1000)
  const s = await addSet(w.id, ex.id, { reps: 10 })
  await updateSet(s.id, { reps: 12 })
  expect((await listSets(w.id))[0].reps).toBe(12)
  await deleteSet(s.id)
  expect(await listSets(w.id)).toHaveLength(0)
})

test('終了すると履歴に入り、記録中ではなくなる', async () => {
  const ex = await pushup()
  const w = await startWorkout(1000)
  await addSet(w.id, ex.id, { reps: 10 })
  expect(await finishWorkout(w.id, 61000)).toBe(true)
  expect(await getActiveWorkout()).toBeUndefined()
  expect(await listFinishedWorkouts()).toMatchObject([{ id: w.id, endedAt: 61000 }])
})

test('セット0件で終了するとワークアウトは破棄される', async () => {
  const w = await startWorkout(1000)
  expect(await finishWorkout(w.id, 2000)).toBe(false)
  expect(await getWorkout(w.id)).toBeUndefined()
  expect(await listFinishedWorkouts()).toHaveLength(0)
})

test('履歴は新しい順', async () => {
  const ex = await pushup()
  for (const start of [1000, 3000, 2000]) {
    const w = await startWorkout(start)
    await addSet(w.id, ex.id, { reps: 10 })
    await finishWorkout(w.id, start + 500)
  }
  expect((await listFinishedWorkouts()).map((w) => w.startedAt)).toEqual([3000, 2000, 1000])
})

test('メモの更新と、セットごとのワークアウト削除', async () => {
  const ex = await pushup()
  const w = await startWorkout(1000)
  await addSet(w.id, ex.id, { reps: 10 })
  await finishWorkout(w.id, 2000)
  await updateWorkoutNote(w.id, '調子よい')
  expect((await getWorkout(w.id))?.note).toBe('調子よい')
  await deleteWorkout(w.id)
  expect(await getWorkout(w.id)).toBeUndefined()
  expect(await listAllSets()).toHaveLength(0)
})

test('前回記録は直近の終了済みワークアウトから取れる', async () => {
  const ex = await pushup()
  const first = await startWorkout(1000)
  await addSet(first.id, ex.id, { reps: 10 })
  await addSet(first.id, ex.id, { reps: 8 })
  await finishWorkout(first.id, 2000)
  const current = await startWorkout(5000)
  await addSet(current.id, ex.id, { reps: 11 })
  expect((await getPreviousSets(ex.id, current.id)).map((s) => s.reps)).toEqual([10, 8])
})

test('種目をアーカイブしても過去の記録は読める', async () => {
  const ex = await pushup()
  const w = await startWorkout(1000)
  await addSet(w.id, ex.id, { reps: 10 })
  await finishWorkout(w.id, 2000)
  await setExerciseArchived(ex.id, true)
  expect(await listSets(w.id)).toMatchObject([{ exerciseId: ex.id, reps: 10 }])
})
```

Run: `npm test` / Expected: FAIL

- [ ] **Step 2: 実装する**

`src/data/workouts.ts`:

```ts
import { db } from '../db/db'
import { previousSets } from '../domain/calc'
import type { SetRecord, SetValues, Workout } from '../domain/types'
import { normalizeSetValues, validateSetValues } from '../domain/validation'

async function checkedValues(exerciseId: string, values: SetValues): Promise<SetValues> {
  const exercise = await db.exercises.get(exerciseId)
  if (!exercise) throw new Error('種目が見つかりません')
  const error = validateSetValues(exercise.type, values)
  if (error) throw new Error(error)
  return normalizeSetValues(exercise.type, values)
}

export async function getActiveWorkout(): Promise<Workout | undefined> {
  return db.workouts.filter((w) => w.endedAt === null).first()
}

export async function startWorkout(now: number = Date.now()): Promise<Workout> {
  return db.transaction('rw', db.workouts, async () => {
    const active = await getActiveWorkout()
    if (active) return active
    const workout: Workout = { id: crypto.randomUUID(), startedAt: now, endedAt: null, note: '' }
    await db.workouts.add(workout)
    return workout
  })
}

export async function finishWorkout(id: string, now: number = Date.now()): Promise<boolean> {
  return db.transaction('rw', db.workouts, db.sets, async () => {
    const count = await db.sets.where('workoutId').equals(id).count()
    if (count === 0) {
      await db.workouts.delete(id)
      return false
    }
    await db.workouts.update(id, { endedAt: now })
    return true
  })
}

export async function listFinishedWorkouts(): Promise<Workout[]> {
  const all = await db.workouts.orderBy('startedAt').reverse().toArray()
  return all.filter((w) => w.endedAt !== null)
}

export async function getWorkout(id: string): Promise<Workout | undefined> {
  return db.workouts.get(id)
}

export async function updateWorkoutNote(id: string, note: string): Promise<void> {
  await db.workouts.update(id, { note })
}

export async function deleteWorkout(id: string): Promise<void> {
  await db.transaction('rw', db.workouts, db.sets, async () => {
    await db.sets.where('workoutId').equals(id).delete()
    await db.workouts.delete(id)
  })
}

export async function listSets(workoutId: string): Promise<SetRecord[]> {
  return db.sets.where('workoutId').equals(workoutId).sortBy('order')
}

export async function listAllSets(): Promise<SetRecord[]> {
  return db.sets.toArray()
}

export async function addSet(workoutId: string, exerciseId: string, values: SetValues): Promise<SetRecord> {
  return db.transaction('rw', db.sets, db.exercises, async () => {
    const clean = await checkedValues(exerciseId, values)
    const existing = await db.sets.where('workoutId').equals(workoutId).toArray()
    const order = existing.reduce((max, s) => Math.max(max, s.order), 0) + 1
    const record: SetRecord = { id: crypto.randomUUID(), workoutId, exerciseId, order, ...clean }
    await db.sets.add(record)
    return record
  })
}

export async function updateSet(id: string, values: SetValues): Promise<void> {
  await db.transaction('rw', db.sets, db.exercises, async () => {
    const current = await db.sets.get(id)
    if (!current) throw new Error('セットが見つかりません')
    const clean = await checkedValues(current.exerciseId, values)
    await db.sets.put({
      id: current.id,
      workoutId: current.workoutId,
      exerciseId: current.exerciseId,
      order: current.order,
      ...clean,
    })
  })
}

export async function deleteSet(id: string): Promise<void> {
  await db.sets.delete(id)
}

export async function getPreviousSets(exerciseId: string, currentWorkoutId: string | null): Promise<SetRecord[]> {
  const [workouts, sets] = await Promise.all([
    db.workouts.toArray(),
    db.sets.where('exerciseId').equals(exerciseId).toArray(),
  ])
  return previousSets(exerciseId, currentWorkoutId, workouts, sets)
}
```

- [ ] **Step 3: 確認してコミット**

Run: `npm test` → PASS

```bash
git add -A && git commit -m "feat: add workout and set repository"
```

---

### Task 6: 体重と設定のリポジトリ

**Files:**
- Create: `src/data/body.ts`, `src/data/settings.ts`
- Test: `src/data/body.test.ts`, `src/data/settings.test.ts`

**Interfaces:**
- Produces:
  - `saveBodyLog(date: string, weightKg: number): Promise<void>`(同じ日は上書き、範囲外は throw)
  - `listBodyLogs(): Promise<BodyLog[]>`(新しい順)
  - `latestBodyLog(): Promise<BodyLog | undefined>`
  - `deleteBodyLog(date: string): Promise<void>`
  - `getSettings(): Promise<Settings>`(`restTimerSec` の既定は 60)
  - `setSetting<K extends keyof Settings>(key: K, value: Settings[K] | undefined): Promise<void>`(undefined で未設定に戻す。不正値は throw)

- [ ] **Step 1: 失敗するテストを書く**

`src/data/body.test.ts`:

```ts
import { resetDb } from '../test/resetDb'
import { deleteBodyLog, latestBodyLog, listBodyLogs, saveBodyLog } from './body'

beforeEach(resetDb)

test('同じ日の体重は上書きされる', async () => {
  await saveBodyLog('2026-11-30', 72.4)
  await saveBodyLog('2026-11-30', 72.1)
  expect(await listBodyLogs()).toEqual([{ date: '2026-11-30', weightKg: 72.1 }])
})

test('新しい順に並び、最新が取れ、削除できる', async () => {
  await saveBodyLog('2026-11-28', 73)
  await saveBodyLog('2026-11-30', 72)
  await saveBodyLog('2026-11-29', 72.5)
  expect((await listBodyLogs()).map((l) => l.date)).toEqual(['2026-11-30', '2026-11-29', '2026-11-28'])
  expect(await latestBodyLog()).toEqual({ date: '2026-11-30', weightKg: 72 })
  await deleteBodyLog('2026-11-30')
  expect((await latestBodyLog())?.date).toBe('2026-11-29')
})

test('範囲外の体重と不正な日付は保存されない', async () => {
  await expect(saveBodyLog('2026-11-30', 10)).rejects.toThrow()
  await expect(saveBodyLog('2026/11/30', 70)).rejects.toThrow()
  expect(await listBodyLogs()).toHaveLength(0)
  expect(await latestBodyLog()).toBeUndefined()
})
```

`src/data/settings.test.ts`:

```ts
import { resetDb } from '../test/resetDb'
import { getSettings, setSetting } from './settings'

beforeEach(resetDb)

test('未設定のときはレストタイマー60秒だけが入っている', async () => {
  expect(await getSettings()).toEqual({ restTimerSec: 60 })
})

test('保存した値が読め、undefined で未設定に戻る', async () => {
  await setSetting('targetWeightKg', 68)
  await setSetting('targetDate', '2027-03-31')
  await setSetting('weeklyWorkoutTarget', 3)
  await setSetting('restTimerSec', 90)
  expect(await getSettings()).toEqual({
    targetWeightKg: 68,
    targetDate: '2027-03-31',
    weeklyWorkoutTarget: 3,
    restTimerSec: 90,
  })
  await setSetting('targetWeightKg', undefined)
  await setSetting('restTimerSec', undefined)
  expect(await getSettings()).toEqual({ targetDate: '2027-03-31', weeklyWorkoutTarget: 3, restTimerSec: 60 })
})

test('不正な値は保存されない', async () => {
  await expect(setSetting('heightCm', 50)).rejects.toThrow()
  await expect(setSetting('targetWeightKg', 500)).rejects.toThrow()
  await expect(setSetting('weeklyWorkoutTarget', 0)).rejects.toThrow()
  await expect(setSetting('weeklyCardioKmTarget', -1)).rejects.toThrow()
  await expect(setSetting('targetDate', '来月')).rejects.toThrow()
  await expect(setSetting('restTimerSec', 0)).rejects.toThrow()
  expect(await getSettings()).toEqual({ restTimerSec: 60 })
})
```

Run: `npm test` / Expected: FAIL

- [ ] **Step 2: 実装する**

`src/data/body.ts`:

```ts
import { db } from '../db/db'
import type { BodyLog } from '../domain/types'
import { validateWeightKg } from '../domain/validation'

export const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/

export async function saveBodyLog(date: string, weightKg: number): Promise<void> {
  if (!DATE_KEY.test(date)) throw new Error('日付の形式が正しくありません')
  const error = validateWeightKg(weightKg)
  if (error) throw new Error(error)
  await db.bodyLogs.put({ date, weightKg })
}

export async function listBodyLogs(): Promise<BodyLog[]> {
  return db.bodyLogs.orderBy('date').reverse().toArray()
}

export async function latestBodyLog(): Promise<BodyLog | undefined> {
  return db.bodyLogs.orderBy('date').last()
}

export async function deleteBodyLog(date: string): Promise<void> {
  await db.bodyLogs.delete(date)
}
```

`src/data/settings.ts`:

```ts
import { db } from '../db/db'
import type { Settings } from '../domain/types'
import { validateHeightCm, validatePositive, validateWeightKg } from '../domain/validation'
import { DATE_KEY } from './body'

export const DEFAULT_REST_TIMER_SEC = 60

const validators: { [K in keyof Settings]-?: (value: NonNullable<Settings[K]>) => string | null } = {
  heightCm: validateHeightCm,
  targetWeightKg: validateWeightKg,
  targetDate: (v) => (DATE_KEY.test(v) ? null : '日付の形式が正しくありません'),
  weeklyWorkoutTarget: validatePositive,
  weeklyCardioKmTarget: validatePositive,
  restTimerSec: validatePositive,
}

export const SETTING_KEYS = Object.keys(validators) as Array<keyof Settings>

export function validateSetting<K extends keyof Settings>(key: K, value: NonNullable<Settings[K]>): string | null {
  return validators[key](value)
}

export async function getSettings(): Promise<Settings> {
  const rows = await db.settings.toArray()
  const settings: Settings = { restTimerSec: DEFAULT_REST_TIMER_SEC }
  for (const row of rows) {
    if ((SETTING_KEYS as string[]).includes(row.key)) {
      ;(settings as unknown as Record<string, unknown>)[row.key] = row.value
    }
  }
  return settings
}

export async function setSetting<K extends keyof Settings>(key: K, value: Settings[K] | undefined): Promise<void> {
  if (value === undefined) {
    await db.settings.delete(key)
    return
  }
  const error = validateSetting(key, value as NonNullable<Settings[K]>)
  if (error) throw new Error(error)
  await db.settings.put({ key, value })
}
```

- [ ] **Step 3: 確認してコミット**

Run: `npm test` → PASS

```bash
git add -A && git commit -m "feat: add body weight and settings repositories"
```

---

### Task 7: エクスポート/インポート

**Files:**
- Create: `src/data/backup.ts`
- Test: `src/data/backup.test.ts`

**Interfaces:**
- Consumes: `db`、`getSettings`、`validateSetting`、`SETTING_KEYS`、`DATE_KEY`、`validateSetValues`、`validateWeightKg`
- Produces:
  - `interface BackupFile`(下記)
  - `exportData(now?: Date): Promise<BackupFile>`
  - `importData(jsonText: string): Promise<void>`(検証に通らなければ throw し、DB は一切変更しない。通れば全テーブルを置き換える)

エクスポートの形(AI に読ませやすいよう、セットをワークアウトの中に入れ、種目名も添える):

```ts
export interface BackupFile {
  version: 1
  exportedAt: string // ISO 8601
  exercises: Exercise[]
  workouts: Array<Workout & { sets: Array<Omit<SetRecord, 'workoutId'> & { exerciseName: string }> }>
  bodyLogs: BodyLog[]
  settings: Partial<Settings>
}
```

- [ ] **Step 1: 失敗するテストを書く**

`src/data/backup.test.ts`:

```ts
import { db } from '../db/db'
import { resetDb } from '../test/resetDb'
import { exportData, importData } from './backup'
import { saveBodyLog } from './body'
import { addExercise } from './exercises'
import { getSettings, setSetting } from './settings'
import { addSet, finishWorkout, startWorkout } from './workouts'

beforeEach(resetDb)

async function snapshot() {
  const byId = <T extends { id: string }>(rows: T[]) => [...rows].sort((a, b) => a.id.localeCompare(b.id))
  return {
    exercises: byId(await db.exercises.toArray()),
    workouts: byId(await db.workouts.toArray()),
    sets: byId(await db.sets.toArray()),
    bodyLogs: await db.bodyLogs.orderBy('date').toArray(),
    settings: await getSettings(),
  }
}

async function fill() {
  const pushup = await addExercise({ name: '腕立て伏せ', category: 'bodyweight', type: 'reps' })
  const run = await addExercise({ name: 'ラン', category: 'cardio', type: 'distance' })
  const w = await startWorkout(1000)
  await addSet(w.id, pushup.id, { reps: 10, load: '赤' })
  await addSet(w.id, run.id, { distanceKm: 3, durationSec: 1200, speedKmh: 9 })
  await finishWorkout(w.id, 5000)
  await updateNoteless()
  await saveBodyLog('2026-11-30', 72.4)
  await setSetting('targetWeightKg', 68)
  await setSetting('restTimerSec', 90)
}

async function updateNoteless() {
  const active = await startWorkout(9000)
  const ex = (await db.exercises.toArray())[0]
  await addSet(active.id, ex.id, { reps: 5 })
}

test('エクスポートはセットをワークアウトの中に入れ、種目名を添える', async () => {
  await fill()
  const file = await exportData(new Date('2026-11-30T10:00:00Z'))
  expect(file.version).toBe(1)
  expect(file.exportedAt).toBe('2026-11-30T10:00:00.000Z')
  expect(file.exercises).toHaveLength(2)
  const finished = file.workouts.find((w) => w.endedAt === 5000)!
  expect(finished.sets.map((s) => s.exerciseName)).toEqual(['腕立て伏せ', 'ラン'])
  expect(finished.sets[0]).not.toHaveProperty('workoutId')
  expect(file.bodyLogs).toEqual([{ date: '2026-11-30', weightKg: 72.4 }])
  expect(file.settings).toEqual({ targetWeightKg: 68, restTimerSec: 90 })
})

test('エクスポート→全消去→インポートで元と同じデータに戻る', async () => {
  await fill()
  const before = await snapshot()
  const text = JSON.stringify(await exportData())
  await resetDb()
  await importData(text)
  expect(await snapshot()).toEqual(before)
})

test('インポートは既存データを置き換える', async () => {
  await fill()
  const text = JSON.stringify(await exportData())
  await addExercise({ name: '余分な種目', category: 'other', type: 'reps' })
  await saveBodyLog('2026-12-01', 80)
  await setSetting('heightCm', 175)
  await importData(text)
  expect(await db.exercises.count()).toBe(2)
  expect(await db.bodyLogs.count()).toBe(1)
  expect(await getSettings()).toEqual({ targetWeightKg: 68, restTimerSec: 90 })
})

describe('不正なファイルではデータが変わらない', () => {
  const cases: Array<[string, (file: any) => unknown]> = [
    ['JSON ではない', () => 'これはJSONではない'],
    ['version が違う', (f) => ({ ...f, version: 2 })],
    ['exercises がない', (f) => ({ ...f, exercises: undefined })],
    ['種目のタイプが不正', (f) => ({ ...f, exercises: [{ ...f.exercises[0], type: 'weight' }] })],
    ['セットが存在しない種目を指す', (f) => ({
      ...f,
      workouts: [{ ...f.workouts[0], sets: [{ ...f.workouts[0].sets[0], exerciseId: 'nope' }] }],
    })],
    ['セットの値が不正', (f) => ({
      ...f,
      workouts: [{ ...f.workouts[0], sets: [{ ...f.workouts[0].sets[0], reps: 0 }] }],
    })],
    ['体重が範囲外', (f) => ({ ...f, bodyLogs: [{ date: '2026-11-30', weightKg: 5 }] })],
    ['設定値が不正', (f) => ({ ...f, settings: { heightCm: 10 } })],
    ['ID が重複', (f) => ({ ...f, exercises: [f.exercises[0], f.exercises[0]] })],
  ]

  test.each(cases)('%s', async (_name, mutate) => {
    await fill()
    const before = await snapshot()
    const file = JSON.parse(JSON.stringify(await exportData()))
    const mutated = mutate(file)
    const text = typeof mutated === 'string' ? mutated : JSON.stringify(mutated)
    await expect(importData(text)).rejects.toThrow()
    expect(await snapshot()).toEqual(before)
  })
})
```

Run: `npm test` / Expected: FAIL

- [ ] **Step 2: 実装する**

`src/data/backup.ts`:

```ts
import { db } from '../db/db'
import type { BodyLog, Exercise, SetRecord, Settings, Workout } from '../domain/types'
import { validateSetValues, validateWeightKg } from '../domain/validation'
import { DATE_KEY } from './body'
import { getSettings, SETTING_KEYS, validateSetting } from './settings'

export interface BackupFile {
  version: 1
  exportedAt: string
  exercises: Exercise[]
  workouts: Array<Workout & { sets: Array<Omit<SetRecord, 'workoutId'> & { exerciseName: string }> }>
  bodyLogs: BodyLog[]
  settings: Partial<Settings>
}

interface ParsedBackup {
  exercises: Exercise[]
  workouts: Workout[]
  sets: SetRecord[]
  bodyLogs: BodyLog[]
  settings: Array<{ key: string; value: unknown }>
}

export async function exportData(now: Date = new Date()): Promise<BackupFile> {
  const [exercises, workouts, sets, bodyLogs, allSettings, settingRows] = await Promise.all([
    db.exercises.toArray(),
    db.workouts.orderBy('startedAt').toArray(),
    db.sets.toArray(),
    db.bodyLogs.orderBy('date').toArray(),
    getSettings(),
    db.settings.toArray(),
  ])
  const names = new Map(exercises.map((e) => [e.id, e.name]))
  const storedKeys = new Set(settingRows.map((r) => r.key))
  const settings: Record<string, unknown> = {}
  for (const key of SETTING_KEYS) {
    if (storedKeys.has(key)) settings[key] = allSettings[key]
  }
  return {
    version: 1,
    exportedAt: now.toISOString(),
    exercises,
    workouts: workouts.map((w) => ({
      ...w,
      sets: sets
        .filter((s) => s.workoutId === w.id)
        .sort((a, b) => a.order - b.order)
        .map(({ workoutId: _workoutId, ...rest }) => ({ ...rest, exerciseName: names.get(rest.exerciseId) ?? '' })),
    })),
    bodyLogs,
    settings: settings as Partial<Settings>,
  }
}

const fail = (message: string): never => {
  throw new Error(`インポートできません:${message}`)
}
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isString = (v: unknown): v is string => typeof v === 'string' && v.length > 0
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const CATEGORIES = ['bodyweight', 'band', 'cardio', 'other']
const TYPES = ['reps', 'distance', 'duration']
const SET_VALUE_KEYS = ['reps', 'load', 'distanceKm', 'durationSec', 'speedKmh', 'inclinePct'] as const

function parseBackup(jsonText: string): ParsedBackup {
  let raw: unknown
  try {
    raw = JSON.parse(jsonText)
  } catch {
    return fail('JSON として読めません')
  }
  if (!isObject(raw) || raw.version !== 1) return fail('対応していない形式です')
  const { exercises: rawExercises, workouts: rawWorkouts, bodyLogs: rawBodyLogs, settings: rawSettings } = raw
  if (!Array.isArray(rawExercises) || !Array.isArray(rawWorkouts) || !Array.isArray(rawBodyLogs) || !isObject(rawSettings)) {
    return fail('必要な項目がありません')
  }

  const ids = new Set<string>()
  const claim = (id: unknown): string => {
    if (!isString(id) || ids.has(id)) return fail('ID が不正か重複しています')
    ids.add(id)
    return id
  }

  const exercises: Exercise[] = rawExercises.map((e) => {
    if (!isObject(e) || !isString(e.name) || !CATEGORIES.includes(e.category as string) || !TYPES.includes(e.type as string) || typeof e.archived !== 'boolean') {
      return fail('種目のデータが不正です')
    }
    return { id: claim(e.id), name: e.name, category: e.category, type: e.type, archived: e.archived } as Exercise
  })
  const exerciseById = new Map(exercises.map((e) => [e.id, e]))

  const workouts: Workout[] = []
  const sets: SetRecord[] = []
  for (const w of rawWorkouts) {
    if (!isObject(w) || !isNumber(w.startedAt) || !(w.endedAt === null || isNumber(w.endedAt)) || typeof w.note !== 'string' || !Array.isArray(w.sets)) {
      return fail('ワークアウトのデータが不正です')
    }
    const workoutId = claim(w.id)
    workouts.push({ id: workoutId, startedAt: w.startedAt, endedAt: w.endedAt as number | null, note: w.note })
    for (const s of w.sets) {
      if (!isObject(s) || !isNumber(s.order)) return fail('セットのデータが不正です')
      const exercise = exerciseById.get(s.exerciseId as string)
      if (!exercise) return fail('セットが存在しない種目を指しています')
      const record: SetRecord = { id: claim(s.id), workoutId, exerciseId: exercise.id, order: s.order }
      for (const key of SET_VALUE_KEYS) {
        if (s[key] !== undefined) (record as unknown as Record<string, unknown>)[key] = s[key]
      }
      if (record.load !== undefined && typeof record.load !== 'string') return fail('セットのデータが不正です')
      if (validateSetValues(exercise.type, record)) return fail('セットの値が不正です')
      sets.push(record)
    }
  }
  if (workouts.filter((w) => w.endedAt === null).length > 1) return fail('記録中のワークアウトが複数あります')

  const dates = new Set<string>()
  const bodyLogs: BodyLog[] = rawBodyLogs.map((b) => {
    if (!isObject(b) || typeof b.date !== 'string' || !DATE_KEY.test(b.date) || dates.has(b.date) || !isNumber(b.weightKg) || validateWeightKg(b.weightKg)) {
      return fail('体重のデータが不正です')
    }
    dates.add(b.date)
    return { date: b.date, weightKg: b.weightKg }
  })

  const settings: Array<{ key: string; value: unknown }> = []
  for (const key of SETTING_KEYS) {
    const value = rawSettings[key]
    if (value === undefined) continue
    const expected = key === 'targetDate' ? 'string' : 'number'
    if (typeof value !== expected || validateSetting(key, value as never)) return fail('設定の値が不正です')
    settings.push({ key, value })
  }

  return { exercises, workouts, sets, bodyLogs, settings }
}

export async function importData(jsonText: string): Promise<void> {
  const parsed = parseBackup(jsonText)
  await db.transaction('rw', [db.exercises, db.workouts, db.sets, db.bodyLogs, db.settings], async () => {
    await Promise.all([db.exercises.clear(), db.workouts.clear(), db.sets.clear(), db.bodyLogs.clear(), db.settings.clear()])
    await db.exercises.bulkAdd(parsed.exercises)
    await db.workouts.bulkAdd(parsed.workouts)
    await db.sets.bulkAdd(parsed.sets)
    await db.bodyLogs.bulkAdd(parsed.bodyLogs)
    await db.settings.bulkAdd(parsed.settings)
  })
}
```

- [ ] **Step 3: 確認してコミット**

Run: `npm test` → PASS、`npm run build` → 成功(未使用変数 `_workoutId` で型エラーになる場合は、分割代入をやめて `const { workoutId, ...rest } = s; void workoutId` に書き換える)

```bash
git add -A && git commit -m "feat: add JSON export and validated import"
```

---

### Task 8: 共通 UI と画面の骨組み

**Files:**
- Create: `src/ui/Button.tsx`, `src/ui/NumberField.tsx`, `src/ui/ConfirmDialog.tsx`, `src/ui/Card.tsx`, `src/ui/TabBar.tsx`, 各 `features/*/…Page.tsx` の空の骨組み
- Modify: `src/App.tsx`, `src/main.tsx`, `src/App.test.tsx`

**Interfaces:**
- Produces:
  - `<Button variant="primary" | "secondary" | "danger" …buttonProps>`(高さ 44px 以上)
  - `<NumberField label value onChange error? step? unit? inputMode? />` — `value: string`、`onChange(value: string)`。`<label>` と `<input>` を関連付け、`error` があれば入力欄の下に赤字で表示(`role="alert"`)
  - `<ConfirmDialog open title message confirmLabel onConfirm onCancel />` — `role="dialog"`、ボタンは `confirmLabel` と「キャンセル」
  - `<Card>`(角丸の枠)
  - `<TabBar />` — 下部固定。`NavLink` で「ホーム」`/`、「履歴」`/history`、「種目」`/exercises`、「設定」`/settings`
  - ルート:`/`、`/session`、`/history`、`/history/:workoutId`、`/exercises`、`/body`、`/settings`
  - 文字列→数値の変換は各画面で `value.trim() === '' ? undefined : Number(value)` とする

- [ ] **Step 1: テストを更新する**

`src/App.test.tsx` を置き換える:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { resetDb } from './test/resetDb'

beforeEach(async () => {
  await resetDb()
  window.location.hash = '#/'
})

test('タブで4つの画面を行き来できる', async () => {
  const user = userEvent.setup()
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'ホーム' })).toBeInTheDocument()
  for (const name of ['履歴', '種目', '設定', 'ホーム']) {
    await user.click(screen.getByRole('link', { name }))
    expect(await screen.findByRole('heading', { name })).toBeInTheDocument()
  }
})
```

Run: `npm test` / Expected: FAIL

- [ ] **Step 2: 実装する**

- 上の Interfaces どおりに `ui/` の5部品を作る。配色は背景 `bg-slate-900`、カード `bg-slate-800`、主ボタン `bg-emerald-500 text-slate-900`、危険 `bg-rose-600`
- 各ページは、この時点では `<h1>` 見出し(ホーム/記録中/履歴/ワークアウト詳細/種目/体重/設定)だけを持つコンポーネントにする
- `App.tsx` は `HashRouter` + `Routes` + `<TabBar />`。`/session` ではタブバーを隠す。`<main>` には下部タブの高さ分の余白(`pb-20`)を入れる
- `main.tsx` は `ensureSeeded()` の完了を待ってから描画する:

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { ensureSeeded } from './db/seed'
import './index.css'

ensureSeeded().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
```

(`main.tsx` だけは起動処理として `db/seed` を import してよい)

- [ ] **Step 3: 確認してコミット**

Run: `npm test` → PASS、`npm run build` → 成功

```bash
git add -A && git commit -m "feat: add shared UI components, routes and tab bar"
```

---

### Task 9: 種目画面

**Files:**
- Modify: `src/features/exercises/ExercisesPage.tsx`
- Test: `src/features/exercises/ExercisesPage.test.tsx`

**Interfaces:**
- Consumes: `listExercises`、`addExercise`、`renameExercise`、`setExerciseArchived`、`CATEGORY_LABELS`、`TYPE_LABELS`、`useLiveQuery`(dexie-react-hooks)

**Behavior:**
- `useLiveQuery(() => listExercises({ includeArchived: true }))` で一覧を取り、カテゴリ見出しごとに表示。各行に種目名と記録タイプ(`TYPE_LABELS`)
- 「種目を追加」ボタン → 名前(`aria-label="種目名"`)、カテゴリ(`<select aria-label="カテゴリ">`)、記録タイプ(`<select aria-label="記録タイプ">`)のフォームと「追加」ボタン。`addExercise` が throw したらメッセージを `role="alert"` で表示し、入力は残す
- 各行の「名前変更」→ その行が入力欄になり「保存」で `renameExercise`。記録タイプは変更 UI を出さない
- 各行の「アーカイブ」→ `setExerciseArchived(id, true)`。アーカイブ済みは末尾の「アーカイブ済み」見出しの下に薄く表示し、「復元」ボタンを出す

- [ ] **Step 1: 失敗するテストを書く**

```tsx
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ensureSeeded } from '../../db/seed'
import { resetDb } from '../../test/resetDb'
import ExercisesPage from './ExercisesPage'

beforeEach(async () => {
  await resetDb()
  await ensureSeeded()
})

test('種目を追加でき、空の名前はエラーになる', async () => {
  const user = userEvent.setup()
  render(<ExercisesPage />)
  await screen.findByText('腕立て伏せ')
  await user.click(screen.getByRole('button', { name: '種目を追加' }))
  await user.click(screen.getByRole('button', { name: '追加' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('種目名を入力してください')
  await user.type(screen.getByLabelText('種目名'), '懸垂')
  await user.selectOptions(screen.getByLabelText('カテゴリ'), 'bodyweight')
  await user.selectOptions(screen.getByLabelText('記録タイプ'), 'reps')
  await user.click(screen.getByRole('button', { name: '追加' }))
  expect(await screen.findByText('懸垂')).toBeInTheDocument()
})

test('アーカイブすると「アーカイブ済み」に移り、復元できる', async () => {
  const user = userEvent.setup()
  render(<ExercisesPage />)
  const row = (await screen.findByText('プランク')).closest('li')!
  await user.click(within(row).getByRole('button', { name: 'アーカイブ' }))
  const archived = await screen.findByRole('region', { name: 'アーカイブ済み' })
  expect(within(archived).getByText('プランク')).toBeInTheDocument()
  await user.click(within(archived).getByRole('button', { name: '復元' }))
  expect(screen.queryByRole('region', { name: 'アーカイブ済み' })).not.toBeInTheDocument()
})
```

(各種目は `<li>`、アーカイブ済みの区画は `<section aria-label="アーカイブ済み">` にする)

Run: `npm test` / Expected: FAIL

- [ ] **Step 2: Behavior どおり実装する**

- [ ] **Step 3: 確認してコミット**

Run: `npm test` → PASS、`npm run build` → 成功

```bash
git add -A && git commit -m "feat: add exercise management screen"
```

---

### Task 10: 記録中画面とレストタイマー

**Files:**
- Modify: `src/features/session/SessionPage.tsx`
- Create: `src/features/session/ExercisePicker.tsx`, `src/features/session/SetForm.tsx`, `src/features/session/RestTimer.tsx`
- Test: `src/features/session/SetForm.test.tsx`, `src/features/session/RestTimer.test.tsx`

**Interfaces:**
- Consumes: Task 5 の全関数、`listExercises`、`getSettings`、`formatSet`、`formatDuration`、`validateSetValues`
- Produces:
  - `<SetForm type={ExerciseType} initial={SetValues} submitLabel={string} onSubmit={(values: SetValues) => Promise<void>} onCancel? />`
  - `<RestTimer seconds={number} startKey={number} />` — `startKey` が変わるたびに `seconds` から数え直す。`startKey === 0` のときは何も表示しない
  - `<ExercisePicker exercises={Exercise[]} onPick={(exercise: Exercise) => void} onClose={() => void} />`

**Behavior — SetForm:**
- 入力欄は type で切り替える(すべて `NumberField`、`load` だけ通常のテキスト入力):
  - `reps`:「回数」(`inputMode="numeric"`)、「負荷(任意)」(例「赤」)
  - `distance`:「距離 (km)」、「時間 (分)」、「速度 (km/h・任意)」、「傾斜 (%・任意)」
  - `duration`:「時間 (秒)」
- `distance` の時間は画面では**分**で入力し、保存時に `durationSec = 分 × 60`(`Math.round`)にする。`initial.durationSec` は分に戻して表示する(小数2桁まで、末尾の0は付けない)
- 送信時に `validateSetValues` を通し、エラーなら `role="alert"` で表示して `onSubmit` を呼ばない。`onSubmit` が throw した場合もそのメッセージを表示し、入力は消さない
- `initial` の値を初期表示する。`initial` が変わったら(別のセットの編集に切り替わったら)入力欄を更新する

**Behavior — RestTimer:**
- 残り時間を `formatDuration` で表示(`role="timer"`)。1秒ごとに減らし、0 になったら「休憩終了」と表示して `navigator.vibrate?.(300)` を呼ぶ
- 「スキップ」ボタンで非表示にする
- 経過は `Date.now()` との差で計算する(画面がスリープから戻っても正しい残り時間になるように)

**Behavior — SessionPage:**
- 表示時に `startWorkout()` を呼んで記録中のワークアウトを得る(既にあれば再開になる)
- `useLiveQuery` で `listSets(workout.id)` と `listExercises({ includeArchived: true })` を取る
- 画面の「種目ブロック」は、このワークアウトのセットに現れる種目(初出順)と、ピッカーで選んだがまだセットのない種目
- 各種目ブロック:
  - 種目名
  - 「前回」:`getPreviousSets(exercise.id, workout.id)` の各セットを `formatSet` で並べる。なければ「前回の記録なし」
  - 今回保存済みのセット一覧(`formatSet`)。各セットに「編集」(`SetForm` をその場に出し `updateSet`)と「削除」(`deleteSet`)
  - 新規セットの `SetForm`(`submitLabel="セット追加"`)。`initial` は、前回の同じ順番(この種目で今回 n 個目なら前回の n 個目)のセットの値。前回にその順番がなければ今回の直前のセットの値。どちらもなければ空
  - セット保存に成功したら `startKey` を増やしてレストタイマーを開始する
- 「種目を追加」→ `ExercisePicker`(アーカイブ済みは出さない。カテゴリのボタンで絞り込み)
- レストタイマーは画面下部に固定。秒数は `getSettings().restTimerSec`
- 「終了」ボタン → `finishWorkout(workout.id)` を呼び `/` へ遷移。セット0件のときは確認なしで破棄され `/` に戻る
- 上部に「メモ」テキストエリア(入力欄から離れたとき `updateWorkoutNote`)

- [ ] **Step 1: 失敗するテストを書く**

`src/features/session/SetForm.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SetForm from './SetForm'

test('reps: 初期値が入り、送信で値が渡る', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  render(<SetForm type="reps" initial={{ reps: 10, load: '赤' }} submitLabel="セット追加" onSubmit={onSubmit} />)
  expect(screen.getByLabelText('回数')).toHaveValue('10')
  await user.clear(screen.getByLabelText('回数'))
  await user.type(screen.getByLabelText('回数'), '12')
  await user.click(screen.getByRole('button', { name: 'セット追加' }))
  expect(onSubmit).toHaveBeenCalledWith({ reps: 12, load: '赤' })
})

test('不正な値では送信されずエラーが出る', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn()
  render(<SetForm type="reps" initial={{}} submitLabel="セット追加" onSubmit={onSubmit} />)
  await user.click(screen.getByRole('button', { name: 'セット追加' }))
  expect(screen.getByRole('alert')).toHaveTextContent('回数は1以上の整数で入力してください')
  expect(onSubmit).not.toHaveBeenCalled()
})

test('distance: 時間は分で入力し秒で渡る', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn().mockResolvedValue(undefined)
  render(
    <SetForm type="distance" initial={{ distanceKm: 3, durationSec: 1200 }} submitLabel="セット追加" onSubmit={onSubmit} />,
  )
  expect(screen.getByLabelText('時間 (分)')).toHaveValue('20')
  await user.clear(screen.getByLabelText('時間 (分)'))
  await user.type(screen.getByLabelText('時間 (分)'), '25.5')
  await user.type(screen.getByLabelText('速度 (km/h・任意)'), '8')
  await user.click(screen.getByRole('button', { name: 'セット追加' }))
  expect(onSubmit).toHaveBeenCalledWith({ distanceKm: 3, durationSec: 1530, speedKmh: 8 })
})

test('保存に失敗したらメッセージを出し入力を残す', async () => {
  const user = userEvent.setup()
  const onSubmit = vi.fn().mockRejectedValue(new Error('保存できませんでした'))
  render(<SetForm type="duration" initial={{ durationSec: 60 }} submitLabel="セット追加" onSubmit={onSubmit} />)
  await user.click(screen.getByRole('button', { name: 'セット追加' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('保存できませんでした')
  expect(screen.getByLabelText('時間 (秒)')).toHaveValue('60')
})
```

(`NumberField` の `<input>` は `type="text"` + `inputMode` とし、値は文字列で持つ。そのため `toHaveValue('10')` は文字列で比較している)

`src/features/session/RestTimer.test.tsx`:

```tsx
import { act, render, screen } from '@testing-library/react'
import RestTimer from './RestTimer'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

test('startKey が 0 のときは表示しない', () => {
  render(<RestTimer seconds={60} startKey={0} />)
  expect(screen.queryByRole('timer')).not.toBeInTheDocument()
})

test('カウントダウンし、0 で休憩終了になる', () => {
  render(<RestTimer seconds={60} startKey={1} />)
  expect(screen.getByRole('timer')).toHaveTextContent('1:00')
  act(() => vi.advanceTimersByTime(15_000))
  expect(screen.getByRole('timer')).toHaveTextContent('0:45')
  act(() => vi.advanceTimersByTime(45_000))
  expect(screen.getByText('休憩終了')).toBeInTheDocument()
})

test('startKey が変わると数え直す', () => {
  const { rerender } = render(<RestTimer seconds={60} startKey={1} />)
  act(() => vi.advanceTimersByTime(30_000))
  rerender(<RestTimer seconds={60} startKey={2} />)
  expect(screen.getByRole('timer')).toHaveTextContent('1:00')
})
```

Run: `npm test` / Expected: FAIL

- [ ] **Step 2: Behavior どおり実装する**

- [ ] **Step 3: 確認してコミット**

Run: `npm test` → PASS、`npm run build` → 成功

```bash
git add -A && git commit -m "feat: add workout session screen with previous sets and rest timer"
```

---

### Task 11: 履歴画面

**Files:**
- Modify: `src/features/history/HistoryPage.tsx`, `src/features/history/WorkoutDetailPage.tsx`
- Test: `src/features/history/history.test.tsx`

**Interfaces:**
- Consumes: `listFinishedWorkouts`、`listAllSets`、`getWorkout`、`listSets`、`updateSet`、`deleteSet`、`updateWorkoutNote`、`deleteWorkout`、`listExercises`、`SetForm`、`ConfirmDialog`、`formatDate`、`formatDuration`、`formatSet`、`workoutDurationSec`

**Behavior — HistoryPage:**
- 終了済みワークアウトを新しい順に表示。各行は `/history/:id` へのリンクで、日付(`formatDate`)、種目数(そのワークアウトのセットに含まれる種目の種類数、「3種目」)、所要時間(`formatDuration`)
- 0件のとき「まだ記録がありません」

**Behavior — WorkoutDetailPage:**
- 見出しは「ワークアウト詳細」、その下に日付と所要時間
- 種目ごとにセットを `formatSet` で一覧(アーカイブ済みの種目も名前を出す)。各セットに「編集」(`SetForm` + `updateSet`、`submitLabel="保存"`)と「削除」
- メモのテキストエリア(`aria-label="メモ"`、入力欄から離れたとき保存)
- 「このワークアウトを削除」→ `ConfirmDialog`(`confirmLabel="削除する"`)→ `deleteWorkout` → `/history` へ遷移
- 存在しない ID のときは「記録が見つかりません」

- [ ] **Step 1: 失敗するテストを書く**

```tsx
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { addExercise } from '../../data/exercises'
import { addSet, finishWorkout, listFinishedWorkouts, listSets, startWorkout } from '../../data/workouts'
import { resetDb } from '../../test/resetDb'
import HistoryPage from './HistoryPage'
import WorkoutDetailPage from './WorkoutDetailPage'

beforeEach(resetDb)

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/history/:workoutId" element={<WorkoutDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

async function seedWorkout() {
  const pushup = await addExercise({ name: '腕立て伏せ', category: 'bodyweight', type: 'reps' })
  const plank = await addExercise({ name: 'プランク', category: 'bodyweight', type: 'duration' })
  const start = new Date(2026, 10, 30, 7, 0).getTime()
  const w = await startWorkout(start)
  await addSet(w.id, pushup.id, { reps: 10 })
  await addSet(w.id, pushup.id, { reps: 8 })
  await addSet(w.id, plank.id, { durationSec: 90 })
  await finishWorkout(w.id, start + 25 * 60 * 1000)
  return w
}

test('記録がないときの表示', async () => {
  renderAt('/history')
  expect(await screen.findByText('まだ記録がありません')).toBeInTheDocument()
})

test('一覧に日付・種目数・所要時間が出て、詳細を開ける', async () => {
  await seedWorkout()
  const user = userEvent.setup()
  renderAt('/history')
  const link = await screen.findByRole('link', { name: /11\/30(月)/ })
  expect(link).toHaveTextContent('2種目')
  expect(link).toHaveTextContent('25:00')
  await user.click(link)
  expect(await screen.findByRole('heading', { name: 'ワークアウト詳細' })).toBeInTheDocument()
  expect(await screen.findByText('10回')).toBeInTheDocument()
  expect(screen.getByText('1:30')).toBeInTheDocument()
})

test('詳細でセットを編集できる', async () => {
  const w = await seedWorkout()
  const user = userEvent.setup()
  renderAt(`/history/${w.id}`)
  const item = (await screen.findByText('10回')).closest('li')!
  await user.click(within(item).getByRole('button', { name: '編集' }))
  await user.clear(screen.getByLabelText('回数'))
  await user.type(screen.getByLabelText('回数'), '15')
  await user.click(screen.getByRole('button', { name: '保存' }))
  expect(await screen.findByText('15回')).toBeInTheDocument()
  expect((await listSets(w.id))[0].reps).toBe(15)
})

test('確認のうえでワークアウトを削除できる', async () => {
  const w = await seedWorkout()
  const user = userEvent.setup()
  renderAt(`/history/${w.id}`)
  await user.click(await screen.findByRole('button', { name: 'このワークアウトを削除' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '削除する' }))
  expect(await screen.findByText('まだ記録がありません')).toBeInTheDocument()
  expect(await listFinishedWorkouts()).toHaveLength(0)
})
```

Run: `npm test` / Expected: FAIL

- [ ] **Step 2: Behavior どおり実装する**

- [ ] **Step 3: 確認してコミット**

Run: `npm test` → PASS、`npm run build` → 成功

```bash
git add -A && git commit -m "feat: add history list and workout detail screens"
```

---

### Task 12: 体重・設定・ホーム

**Files:**
- Modify: `src/features/home/HomePage.tsx`, `src/features/body/BodyPage.tsx`, `src/features/settings/SettingsPage.tsx`
- Create: `src/features/body/WeightEntry.tsx`
- Test: `src/features/home/HomePage.test.tsx`, `src/features/settings/SettingsPage.test.tsx`

**Interfaces:**
- Consumes: Task 5〜7 の関数、`weeklyProgress`、`bmi`、`weightToGo`、`daysUntil`、`toDateKey`
- Produces: `<WeightEntry date={string} initial?: number onSaved? />` — 「体重 (kg)」の `NumberField` と「記録」ボタン。`saveBodyLog` が throw したらメッセージを表示

**Behavior — HomePage:**
- 記録中のワークアウトがなければ「トレーニング開始」、あれば「トレーニングを再開」ボタン。どちらも `/session` へ遷移
- **体重カード**(見出し「体重」):
  - 最新の体重(「72.4 kg」)。記録がなければ「まだ記録がありません」
  - `heightCm` が設定済みかつ体重記録があれば「BMI 22.9」
  - `targetWeightKg` が設定済みかつ体重記録があれば、`weightToGo` の結果が 0 なら「目標達成」、それ以外は「目標まであと {絶対値} kg」
  - `targetDate` が設定済みなら `daysUntil(targetDate, 今日)` が 0 以上のとき「期限まであと {n} 日」、負のとき「期限を過ぎています」
  - `WeightEntry`(`date` は今日。今日の記録があればその値を `initial` に)
  - 「体重の一覧」リンク → `/body`
- **今週の進捗**(見出し「今週」):
  - `weeklyWorkoutTarget` が設定済みなら「トレーニング {workoutCount} / {target} 回」、未設定なら「トレーニング {workoutCount} 回」
  - `weeklyCardioKmTarget` が設定済みなら「有酸素 {cardioKm} / {target} km」、未設定なら「有酸素 {cardioKm} km」
- **最近の記録**:直近5件の終了済みワークアウト(履歴一覧と同じ行の表示、`/history/:id` へのリンク)

**Behavior — BodyPage:**
- 体重記録を新しい順に表示(「11/30 72.4 kg」)。各行に「編集」(`WeightEntry` をその日付で出す)と「削除」(`ConfirmDialog` のあと `deleteBodyLog`)
- 日付を選んで追加するフォーム(`<input type="date" aria-label="日付">` + `WeightEntry`)

**Behavior — SettingsPage:**
- **プロフィールと目標**:「身長 (cm)」「目標体重 (kg)」「達成期限」(`type="date"`)「週のトレーニング回数」「週の有酸素距離 (km)」。「保存」ボタンで各項目を `setSetting` する。空欄は `undefined`(未設定に戻す)。throw されたメッセージは `role="alert"` で表示し、入力は残す。成功時は「保存しました」(`role="status"`)
- **レストタイマー**:30/60/90/120秒のボタン。選ぶと `setSetting('restTimerSec', n)`。現在値のボタンは `aria-pressed="true"`
- **バックアップ**:
  - 「エクスポート」→ `exportData()` を `JSON.stringify(file, null, 2)` し、`training-backup-YYYY-MM-DD.json` としてダウンロード(`Blob` + `URL.createObjectURL` + 一時的な `<a download>`)
  - 「インポート」→ `<input type="file" accept="application/json" aria-label="バックアップファイル">` で選び、`ConfirmDialog`(メッセージ「現在のデータはすべて置き換えられます」、`confirmLabel="置き換える"`)のあと `importData(await file.text())`。成功時「インポートしました」、失敗時は throw されたメッセージを `role="alert"` で表示

- [ ] **Step 1: 失敗するテストを書く**

`src/features/home/HomePage.test.tsx`:

```tsx
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { latestBodyLog, saveBodyLog } from '../../data/body'
import { addExercise } from '../../data/exercises'
import { setSetting } from '../../data/settings'
import { addSet, finishWorkout, startWorkout } from '../../data/workouts'
import { toDateKey } from '../../domain/calc'
import { resetDb } from '../../test/resetDb'
import HomePage from './HomePage'

beforeEach(resetDb)

const renderHome = () =>
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  )

test('何も設定していないときは目標の表示が出ない', async () => {
  renderHome()
  expect(await screen.findByRole('button', { name: 'トレーニング開始' })).toBeInTheDocument()
  const body = screen.getByRole('region', { name: '体重' })
  expect(within(body).getByText('まだ記録がありません')).toBeInTheDocument()
  expect(within(body).queryByText(/BMI/)).not.toBeInTheDocument()
  expect(within(body).queryByText(/目標/)).not.toBeInTheDocument()
  const week = screen.getByRole('region', { name: '今週' })
  expect(within(week).getByText('トレーニング 0 回')).toBeInTheDocument()
  expect(within(week).getByText('有酸素 0 km')).toBeInTheDocument()
})

test('体重・目標・今週の進捗が表示される', async () => {
  const today = toDateKey(new Date())
  await saveBodyLog(today, 72.4)
  await setSetting('heightCm', 175)
  await setSetting('targetWeightKg', 70)
  await setSetting('weeklyWorkoutTarget', 3)
  await setSetting('weeklyCardioKmTarget', 10)
  const run = await addExercise({ name: 'ラン', category: 'cardio', type: 'distance' })
  const w = await startWorkout(Date.now() - 1000)
  await addSet(w.id, run.id, { distanceKm: 4.2, durationSec: 1500 })
  await finishWorkout(w.id, Date.now())

  renderHome()
  const body = await screen.findByRole('region', { name: '体重' })
  expect(await within(body).findByText('72.4 kg')).toBeInTheDocument()
  expect(within(body).getByText('BMI 23.6')).toBeInTheDocument()
  expect(within(body).getByText('目標まであと 2.4 kg')).toBeInTheDocument()
  const week = screen.getByRole('region', { name: '今週' })
  expect(await within(week).findByText('トレーニング 1 / 3 回')).toBeInTheDocument()
  expect(within(week).getByText('有酸素 4.2 / 10 km')).toBeInTheDocument()
})

test('ホームから今日の体重を記録できる', async () => {
  const user = userEvent.setup()
  renderHome()
  await user.type(await screen.findByLabelText('体重 (kg)'), '71.8')
  await user.click(screen.getByRole('button', { name: '記録' }))
  expect(await screen.findByText('71.8 kg')).toBeInTheDocument()
  expect(await latestBodyLog()).toEqual({ date: toDateKey(new Date()), weightKg: 71.8 })
})

test('記録中のワークアウトがあれば再開ボタンになる', async () => {
  await startWorkout()
  renderHome()
  expect(await screen.findByRole('button', { name: 'トレーニングを再開' })).toBeInTheDocument()
})
```

(体重カードは `<section aria-label="体重">`、今週の進捗は `<section aria-label="今週">` にする)

`src/features/settings/SettingsPage.test.tsx`:

```tsx
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { exportData } from '../../data/backup'
import { addExercise, listExercises } from '../../data/exercises'
import { getSettings, setSetting } from '../../data/settings'
import { resetDb } from '../../test/resetDb'
import SettingsPage from './SettingsPage'

beforeEach(resetDb)

test('目標を保存でき、空欄にすると未設定に戻る', async () => {
  await setSetting('targetWeightKg', 70)
  const user = userEvent.setup()
  render(<SettingsPage />)
  const target = await screen.findByLabelText('目標体重 (kg)')
  expect(target).toHaveValue('70')
  await user.clear(target)
  await user.type(screen.getByLabelText('身長 (cm)'), '175')
  await user.type(screen.getByLabelText('週のトレーニング回数'), '3')
  await user.click(screen.getByRole('button', { name: '保存' }))
  expect(await screen.findByRole('status')).toHaveTextContent('保存しました')
  expect(await getSettings()).toEqual({ heightCm: 175, weeklyWorkoutTarget: 3, restTimerSec: 60 })
})

test('不正な値は保存されずエラーが出る', async () => {
  const user = userEvent.setup()
  render(<SettingsPage />)
  await user.type(await screen.findByLabelText('身長 (cm)'), '50')
  await user.click(screen.getByRole('button', { name: '保存' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('身長は100〜250 cmで入力してください')
  expect(await getSettings()).toEqual({ restTimerSec: 60 })
})

test('レストタイマーの秒数を選べる', async () => {
  const user = userEvent.setup()
  render(<SettingsPage />)
  await user.click(await screen.findByRole('button', { name: '90秒' }))
  expect(await screen.findByRole('button', { name: '90秒', pressed: true })).toBeInTheDocument()
  expect((await getSettings()).restTimerSec).toBe(90)
})

test('インポートは確認のうえでデータを置き換え、不正なファイルは拒否する', async () => {
  await addExercise({ name: '懸垂', category: 'bodyweight', type: 'reps' })
  const backup = JSON.stringify(await exportData())
  await addExercise({ name: '余分', category: 'other', type: 'reps' })
  const user = userEvent.setup()
  render(<SettingsPage />)
  const input = await screen.findByLabelText('バックアップファイル')

  await user.upload(input, new File(['壊れたファイル'], 'bad.json', { type: 'application/json' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '置き換える' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('インポートできません')
  expect(await listExercises()).toHaveLength(2)

  await user.upload(input, new File([backup], 'ok.json', { type: 'application/json' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '置き換える' }))
  expect(await screen.findByText('インポートしました')).toBeInTheDocument()
  expect((await listExercises()).map((e) => e.name)).toEqual(['懸垂'])
})
```

(BMI 23.6 は 72.4 ÷ 1.75² = 23.64 の丸め。同じファイルを続けて選べるよう、処理後に `<input type="file">` の `value` を空に戻すこと)

Run: `npm test` / Expected: FAIL

- [ ] **Step 2: Behavior どおり実装する**

- [ ] **Step 3: 確認してコミット**

Run: `npm test` → PASS、`npm run build` → 成功

```bash
git add -A && git commit -m "feat: add home dashboard, body weight log and settings screens"
```

---

### Task 13: 通しテストと仕上げ

**Files:**
- Create: `src/flow.test.tsx`, `README.md`
- Modify: 通しテストで見つかった不具合の箇所

- [ ] **Step 1: 通しテストを書く**

`src/flow.test.tsx`:

```tsx
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { ensureSeeded } from './db/seed'
import { resetDb } from './test/resetDb'

beforeEach(async () => {
  await resetDb()
  await ensureSeeded()
  window.location.hash = '#/'
})

async function logPushups(user: ReturnType<typeof userEvent.setup>, reps: string[]) {
  await user.click(await screen.findByRole('button', { name: 'トレーニング開始' }))
  await user.click(await screen.findByRole('button', { name: '種目を追加' }))
  await user.click(await screen.findByRole('button', { name: '腕立て伏せ' }))
  for (const value of reps) {
    const field = await screen.findByLabelText('回数')
    await user.clear(field)
    await user.type(field, value)
    await user.click(screen.getByRole('button', { name: 'セット追加' }))
    await screen.findByText(`${value}回`)
  }
  await user.click(screen.getByRole('button', { name: '終了' }))
  await screen.findByRole('heading', { name: 'ホーム' })
}

test('記録→終了→履歴に表示→次回は前回の値が初期値になる', async () => {
  const user = userEvent.setup()
  render(<App />)

  await logPushups(user, ['10', '8'])

  await user.click(screen.getByRole('link', { name: '履歴' }))
  const row = await screen.findByRole('link', { name: /1種目/ })
  await user.click(row)
  expect(await screen.findByText('10回')).toBeInTheDocument()
  expect(screen.getByText('8回')).toBeInTheDocument()

  await user.click(screen.getByRole('link', { name: 'ホーム' }))
  await user.click(await screen.findByRole('button', { name: 'トレーニング開始' }))
  await user.click(await screen.findByRole('button', { name: '種目を追加' }))
  await user.click(await screen.findByRole('button', { name: '腕立て伏せ' }))
  const previous = await screen.findByRole('region', { name: '前回' })
  expect(within(previous).getByText('10回')).toBeInTheDocument()
  expect(within(previous).getByText('8回')).toBeInTheDocument()
  expect(await screen.findByLabelText('回数')).toHaveValue('10')
  await user.click(screen.getByRole('button', { name: 'セット追加' }))
  expect(await screen.findByLabelText('回数')).toHaveValue('8')
})

test('セットなしで終了すると履歴に残らない', async () => {
  const user = userEvent.setup()
  render(<App />)
  await user.click(await screen.findByRole('button', { name: 'トレーニング開始' }))
  await user.click(await screen.findByRole('button', { name: '終了' }))
  await screen.findByRole('heading', { name: 'ホーム' })
  await user.click(screen.getByRole('link', { name: '履歴' }))
  expect(await screen.findByText('まだ記録がありません')).toBeInTheDocument()
})
```

(このテストが要求する構造:記録中画面の「前回」は種目ブロックごとに `<section aria-label="前回">`。`ExercisePicker` の各種目は種目名をアクセシブルネームに持つ `<button>`。レストタイマーは記録中画面の操作を妨げない)

Run: `npm test` / Expected: 既存の画面実装と食い違う点があれば FAIL。その場合はテストではなく画面側を直す(テストの要求が仕様と矛盾する場合のみ報告する)

- [ ] **Step 2: README を書く**

`README.md` に、アプリの概要(3〜4行)、`npm install` / `npm run dev` / `npm test` / `npm run build` の使い方、データが端末内 IndexedDB にのみ保存されること、バックアップは設定画面のエクスポートで行うことを書く。

- [ ] **Step 3: 全体確認**

```bash
npm test          # すべて PASS
npm run build     # 成功
npx tsc -b        # 型エラーなし
```

`grep -rn "db/db\|db/seed" src/features src/ui` が何も返さないこと(画面から DB を直接触っていない)。

`npm run preview` を起動し、ブラウザの幅 390px で次を手で確認する:トレーニング開始 → 種目追加 → セット追加 → レストタイマーが動く → 終了 → 履歴に出る → 体重を記録 → 設定で目標体重を保存 → ホームに「目標まであと…」が出る → エクスポートでファイルが落ちる。DevTools の Application タブで Service Worker が登録され、オフラインにして再読み込みしても起動すること。

- [ ] **Step 4: コミット**

```bash
git add -A && git commit -m "test: add end-to-end flow test and README"
```

---

## プラン外(利用者の確認が必要)

- GitHub リポジトリの作成、push、GitHub Pages での公開。無料プランの GitHub Pages は公開リポジトリが前提になるため、ソースコードを公開してよいかを利用者に確認してから行う
- スマホ実機でのホーム画面追加と機内モードでの動作確認
