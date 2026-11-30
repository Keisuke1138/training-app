# 第2弾(計画+お手本トレーナー)Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ホームに今日のメニューを出し、3D トレーナーのお手本に合わせて行うだけでセットが記録されるようにする。

**Architecture:** 第1弾の層構造(`domain/` → `data/` → `features/`)を保ったまま、メニューとスケジュールのテーブルを追加する。お手本は React にも DB にも依存しない `trainer/`(three.js)と、進行計算の純粋関数 `domain/guide.ts` に分け、画面 `features/guide/` がつなぐ。

**Tech Stack:** 第1弾と同じ + three.js(`three`、`@types/three` はインストール済み)

**仕様書:** `docs/superpowers/specs/2026-11-30-phase2-plan-and-guide-design.md`(必読。データ定義、おすすめプランの中身、画面の振る舞い、テスト項目はすべてそちらにある)

## Global Constraints

- 第1弾の Global Constraints(`docs/superpowers/plans/2026-11-30-training-app-phase1.md`)をすべて引き継ぐ
- 既存のテスト(77件)を壊さない。既存テストの変更が必要なのは、仕様変更で文言や構造が変わる箇所だけ(タブが5つになる、ホームのボタン文言、バックアップの version)。変更したテストは報告する
- 既存利用者のデータを失わない。Dexie は `version(2)` を追加し、`version(1)` の定義は残す
- 各タスクはテストを先に書く。テスト項目は仕様書の「テスト」の節に従う
- コードの書式:2スペース、セミコロンなし、シングルクォート、1行120文字以内、複数行の JSX は `return (` … `)` で囲む、JSX は1要素1行
- 見た目:第1弾の部品(`Button`、`Card`、`SectionHeading`、`SetRow`、`NumberField`、`ConfirmDialog`)を使い、隣り合うボタンには 8px 以上の間隔、選択中の項目は `aria-pressed` とエメラルド色で示す
- `three` を import してよいのは `src/trainer/` と、それを遅延読み込みする `src/features/guide/TrainerStage.tsx` だけ。`TrainerStage` は `React.lazy` で読み込み、メインのバンドルに three を含めない
- `docs/superpowers/reference/trainer/poses.js` の姿勢の数値と `trainer.js` の骨の制御ロジックは変更せずに移植する

---

### Task 1: データ層(DB v2、メニュー、スケジュール、おすすめプラン)

**Files:** `src/domain/types.ts`、`src/db/db.ts`、`src/db/seed.ts`、`src/domain/presets.ts`、`src/domain/plan.ts`、`src/data/routines.ts`、`src/data/workouts.ts`、`src/data/backup.ts` と各テスト

**Interfaces (Produces):**

```ts
// domain/types.ts
export type PoseKey = 'pushup' | 'squat' | 'lunge' | 'crunch' | 'backExtension' | 'plank' | 'stretch' | 'bandRow'
  | 'bandChestPress' | 'bandShoulderPress' | 'bandCurl' | 'bandSquat' | 'run' | 'walk'
export interface RoutineItem { exerciseId: string; sets: number; reps?: number; durationSec?: number; distanceKm?: number }
export interface Routine { id: string; name: string; items: RoutineItem[] }
export interface ScheduleEntry { weekday: number; routineId: string } // 0 = 月曜
// Exercise に poseKey?: PoseKey、Workout に routineId?: string を追加

// domain/presets.ts
export const POSE_KEY_BY_SEED_NAME: Record<string, PoseKey>
export interface PresetPlan { key: string; name: string; description: string; routines: PresetRoutine[]; week: (string | null)[] }
export const PRESET_PLANS: PresetPlan[] // 3件。week は月〜日の7要素でメニュー名か null

// domain/plan.ts
export function weekdayIndex(date: Date): number // 月曜 = 0
export function todayPlan(schedule: ScheduleEntry[], routines: Routine[], workouts: Workout[], now: Date):
  { status: 'none' | 'rest' | 'todo' | 'done'; routine?: Routine } // none = スケジュールが空
export function weeklyPlanProgress(schedule: ScheduleEntry[], workouts: Workout[], now: Date): { planned: number; done: number }
export function formatTarget(type: ExerciseType, item: RoutineItem): string // 例「3セット × 10回」「1セット × 3 km / 20:00」
export function initialSetValues(previous: SetRecord | undefined, last: SetRecord | undefined, target: RoutineItem | undefined): SetValues

// data/routines.ts
export function listRoutines(): Promise<Routine[]>
export function getRoutine(id: string): Promise<Routine | undefined>
export function saveRoutine(input: { id?: string; name: string; items: RoutineItem[] }): Promise<Routine> // 検証して追加または更新
export function deleteRoutine(id: string): Promise<void> // スケジュールからも外す
export function getSchedule(): Promise<ScheduleEntry[]>
export function setScheduleDay(weekday: number, routineId: string | null): Promise<void>
export function applyPreset(key: string): Promise<void> // メニューとスケジュールを置き換える

// data/workouts.ts
export function startWorkout(now?: number, routineId?: string): Promise<Workout> // 記録中があればそれを返す(routineId は変えない)
```

- [ ] 仕様書「1. 計画 › データ」「おすすめプラン」「バックアップ」とテスト項目(`domain/plan`、`data/routines`、DB 移行、バックアップ)を実装する
- [ ] `ensureSeeded` は新規の初期種目に `poseKey` を付ける。v2 への `upgrade` で既存の種目に名前一致で `poseKey` を付ける
- [ ] `npm test`、`npm run build`、`npm run lint` が通ること

### Task 2: プラン画面とホーム・記録中・履歴の変更

**Files:** `src/features/plan/PlanPage.tsx`、`RoutineEditPage.tsx`、`PresetPicker.tsx`、`src/App.tsx`、`src/ui/TabBar.tsx`、`src/features/home/`、`src/features/session/`、`src/features/history/` と各テスト

- [ ] 仕様書「1. 計画 › 画面」を実装する。ホームの「このメニューで開始」は `startWorkout(Date.now(), routine.id)` を呼んでから `/session` へ遷移する
- [ ] 通しテスト:プラン適用 → ホームに今日のメニュー → 開始 → 種目と目標が並ぶ(曜日に依存しないよう、テストでは `setScheduleDay(weekdayIndex(new Date()), …)` で今日に割り当てる)
- [ ] `npm test`、`npm run build`、`npm run lint` が通ること

### Task 3: お手本モード

**Files:** `src/domain/guide.ts`、`src/trainer/poses.ts`、`src/trainer/rig.ts`、`src/features/guide/GuidedSet.tsx`、`TrainerStage.tsx`、`useSpeech.ts`、`src/features/session/`、`src/domain/types.ts`(Settings)、`src/data/settings.ts`、`vite.config.ts` と各テスト

**Interfaces (Produces):**

```ts
// domain/types.ts の Settings に追加
guideTempo?: 'slow' | 'normal' | 'fast'  // 既定 'normal'
guideVoice?: boolean                     // 既定 true

// domain/guide.ts
export const REP_SECONDS: Record<'slow' | 'normal' | 'fast', number> // 3.4 / 2.6 / 1.9
export const COUNTDOWN_SECONDS = 3
export type GuideMode =
  | { kind: 'reps'; target: number; repSeconds: number }
  | { kind: 'hold'; targetSec: number }
  | { kind: 'cardio'; targetSec?: number; period: number }
export interface GuideFrame {
  countdown: number | null   // 開始前の 3,2,1。本編では null
  count: number              // reps: 完了回数 / hold・cardio: 経過秒(整数)
  remainingSec: number | null
  poseT: number              // 0〜1。姿勢 a→b の補間値
  cueIndex: 0 | 1
  done: boolean
}
export function guideFrame(mode: GuideMode, elapsedSec: number): GuideFrame // elapsedSec はカウントダウンを含む経過

// trainer/rig.ts
export function createTrainer(opts: { container: HTMLElement; modelUrl: string }):
  Promise<{ draw(key: PoseKey, t: number): void; resize(): void; dispose(): void }>

// features/guide/GuidedSet.tsx
<GuidedSet exercise={Exercise} setNumber={number} target={RoutineItem | undefined} previous={SetRecord | undefined}
  onSave={(values: SetValues) => Promise<void>} onClose={() => void} />
```

- [ ] `poses.js` と `trainer.js` を TypeScript に移植する(数値とロジックは変えない。`modelUrl` は `import.meta.env.BASE_URL + 'models/trainer.glb'`)
- [ ] 回数種目の 1 回の中の姿勢の動き:進行 0〜0.42 で 0→1(ease in-out)、0.42〜0.5 は 1、0.5〜0.92 で 1→0、残りは 0。`cycle` は `0.5 - 0.5 * cos(2π × 経過 / period)`、`hold` は 4 秒周期でゆっくり 0↔1
- [ ] 仕様書「2. お手本モード」を実装する。経過時間は `performance.now()` の差で計算し、一時停止中は進めない
- [ ] `vite.config.ts` の `VitePWA` に `workbox: { globPatterns: ['**/*.{js,css,html,png,svg,webmanifest,glb}'], maximumFileSizeToCacheInBytes: 6 * 1024 * 1024 }` を設定する
- [ ] テスト:`domain/guide` の単体テスト、`GuidedSet` の画面テスト(`TrainerStage` を `vi.mock` で差し替え、フェイクタイマー使用)
- [ ] `npm test`、`npm run build`、`npm run lint` が通ること。ビルド結果で three が別チャンクになっていること(メインの JS が第1弾より大幅に増えていない)
