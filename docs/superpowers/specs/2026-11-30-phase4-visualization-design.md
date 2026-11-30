# 第4弾 設計書:可視化(グラフ、自己ベスト、継続)

日付:2026-11-30
前提:第1〜3弾が実装済み。DB の変更はない(既存の記録から計算するだけ)。

## 目的

たまった記録を「続けられているか」「伸びているか」「偏っていないか」が一目で分かる形で見せる。

## 画面構成

- 下のタブ「履歴」を「記録」に変える。行き先は新しい画面 `/stats`(見出し「記録」)。タブは `/stats` と `/history` 以下のどちらにいても選択中の色にする
- `/stats`(グラフ)と `/history`(一覧、見出しは「履歴」のまま)の上部に、同じ切り替えリンク2つ「グラフ」「一覧」を置く(`ui/RecordTabs.tsx`、現在の側に `aria-current="page"`)
- グラフは外部ライブラリを使わず SVG で自前で描く

## グラフ画面(`/stats`)の内容

上から順に、それぞれ `section`(`aria-label` は見出しと同じ)。

### 1. 継続

- 「連続 N 日」(大きく)と「最長 N 日」
- 直近5週間のカレンダー:月曜始まり、7列×5行。運動した日は緑の塗り、今日は枠線、未来の日は薄く。各マスに日付の数字。`aria-label` は「11/30 運動あり」「11/29 運動なし」
- 週ごとの回数:直近12週の棒グラフ。週の目標回数(`weeklyWorkoutTarget`)があれば破線の目標線

「運動した日」= 終了済みワークアウトの `startedAt` の日付(端末のローカル時刻)。
連続日数 = 今日から(今日まだなら昨日から)さかのぼって途切れるまでの日数。今日も昨日もなければ 0。

### 2. 体重

- 折れ線グラフ。目標体重があれば破線の水平線と「目標 65 kg」のラベル
- 期間の切り替えボタン3つ「1か月」「3か月」「全期間」(`aria-pressed`、初期は「3か月」)。1か月 = 今日を含む直近30日、3か月 = 直近90日
- グラフの下に「最新 68.2 kg」「期間内の変化 −1.3 kg」(符号つき、小数1桁、変化なしは「±0 kg」)
- 記録が1件もなければ「体重を記録するとグラフが表示されます」。1件だけなら点を1つ描く
- 「体重の一覧」へのリンク(`/body`)

### 3. 種目ごとの伸び

- 種目の選択(`select`、`aria-label`「種目」)。記録のある種目だけを、記録回数の多い順に並べる。初期は先頭
- 選んだ種目の、ワークアウトごとの値の折れ線グラフ(直近20回分)
- 値の決め方(種目のタイプ別):
  - 回数:その日の1セットの最高回数(単位「回」)
  - 時間:その日の1セットの最長秒数(`formatDuration` で表示)
  - 距離×時間:その日の合計距離(単位「km」、小数2桁まで)
- グラフの下に「自己ベスト 15回(11/30)」と「記録 8 回」
- 記録のある種目が1つもなければ「トレーニングを記録するとグラフが表示されます」

### 4. 部位バランス

- 直近28日間に、部位(`BODY_PARTS` の8つ)ごとに何セット行ったかの横棒グラフ。8つすべてを固定の順で表示(0 も表示)
- 数え方:セットの種目の primary の筋肉が、その部位の筋肉に1つでも含まれれば、その部位に1セット。1セットが複数の部位に数えられてよい。`poseKey` のない種目は数えない
- すべて 0 なら「直近4週間の記録がありません」

### 5. 有酸素

- 週ごとの合計距離(km)の棒グラフ、直近12週。目標(`weeklyCardioKmTarget`)があれば破線の目標線
- 距離の記録が1つもなければ「有酸素運動を記録するとグラフが表示されます」

## 自己ベスト更新のお知らせ

- 記録中画面の「終了」を押して保存されたら、ホームではなくそのワークアウトの詳細(`/history/{id}`)へ移動する(`navigate` の `state` に `{ justFinished: true }`)。セットが1つもなく破棄された場合は従来どおりホームへ
- 詳細画面:`justFinished` のとき見出しの下に「おつかれさまでした」を表示
- 詳細画面は常に、そのワークアウトで自己ベストを更新した種目があれば「自己ベスト更新」の枠を表示し、「腕立て伏せ 12回(これまで 10回)」のように並べる
- 自己ベスト更新の定義:その種目の値(上のタイプ別の値)が、それより前(`startedAt` が小さい)の終了済みワークアウトでの最高値を上回る。それより前に記録がない種目(初めての記録)は含めない

## ホーム

- 「今週」の枠の先頭に「連続 N 日」を表示(N が 0 のときは出さない)
- 「今週」の枠に「グラフを見る」のリンク(`/stats`)

## グラフの見た目の決まり

- 系列は1グラフに1つだけ。色は緑1色(`#34d399`)。目標線は灰色(`#94a3b8`)の破線。凡例は付けない(見出しが内容を示す)
- 折れ線:太さ 2px、点は半径 4px(背景色 `#1e293b` の 2px の縁取り)。棒:上端だけ角丸 4px、棒どうしの間隔 2px 以上
- 軸・目盛り線は控えめ(`#334155`)、文字は `#94a3b8` の 11px。目盛りは y 軸に3本程度、x 軸のラベルは最初・中央・最後など重ならない数だけ
- 数字や説明の文字にグラフの色を使わない(文字は通常の文字色)
- 点や棒をタップ(またはマウスを乗せる)と、その値と日付をグラフの上の1行に表示する(例「11/30 68.2 kg」)。初期は最新の値を表示
- 各グラフの `svg` は `role="img"` と、内容を要約した `aria-label`(例「体重の推移。最新 68.2 kg」)を持つ
- y 軸の範囲:折れ線は最小値と最大値(目標線を含む)に上下の余白を足す。棒は 0 から

## コード構成

```
src/domain/stats.ts          純粋関数(下記)
src/ui/charts/LineChart.tsx  折れ線(点の配列、目標線、値の書式関数を受け取る)
src/ui/charts/BarChart.tsx   縦棒(同上)
src/ui/charts/HBarChart.tsx  横棒(部位バランス)
src/ui/RecordTabs.tsx        「グラフ」「一覧」の切り替え
src/features/stats/          StatsPage と各セクション(StreakSection, WeightSection, ExerciseSection,
                             BalanceSection, CardioSection)
src/features/history/        WorkoutDetailPage に自己ベスト更新、HistoryPage に切り替え
src/features/session/        終了時の遷移先
src/features/home/           連続日数とリンク
```

### `src/domain/stats.ts`

```ts
export function activeDateKeys(workouts: Workout[]): Set<string>            // 終了済みのみ、'YYYY-MM-DD'
export function currentStreak(keys: Set<string>, today: string): number
export function longestStreak(keys: Set<string>): number
export interface CalendarDay { date: string; day: number; active: boolean; today: boolean; future: boolean }
export function calendarWeeks(keys: Set<string>, now: Date, weeks?: number): CalendarDay[][]   // 既定 5、最後の行が今週
export interface WeekValue { weekStart: string; label: string; value: number }   // label は 'M/D'(週の月曜)
export function weeklyWorkoutCounts(workouts: Workout[], now: Date, weeks?: number): WeekValue[]      // 既定 12、古い順
export function weeklyCardioKm(workouts: Workout[], sets: SetRecord[], now: Date, weeks?: number): WeekValue[]
export type WeightRange = '1m' | '3m' | 'all'
export function weightSeries(logs: BodyLog[], range: WeightRange, today: string): BodyLog[]    // 日付の古い順
export function weightChange(series: BodyLog[]): number | null             // 最後 − 最初、小数1桁。2件未満は null
export interface ExercisePoint { workoutId: string; at: number; value: number }
export function exerciseSeries(exercise: Exercise, workouts: Workout[], sets: SetRecord[]): ExercisePoint[]  // 古い順、全件
export function personalBest(series: ExercisePoint[]): ExercisePoint | null   // 同じ値なら最初に達成したもの
export function formatMetric(type: ExerciseType, value: number): string      // '12回' / '1:30' / '3.25 km'
export interface NewRecord { exercise: Exercise; value: number; previous: number }
export function newRecords(workoutId: string, exercises: Exercise[], workouts: Workout[], sets: SetRecord[]): NewRecord[]
export function partBalance(exercises: Exercise[], workouts: Workout[], sets: SetRecord[], now: Date, days?: number):
  Array<{ key: BodyPartKey; label: string; sets: number }>                   // 既定 28、BODY_PARTS の順
export function exercisesWithRecords(exercises: Exercise[], workouts: Workout[], sets: SetRecord[]):
  Array<{ exercise: Exercise; count: number }>                               // count = 記録のあるワークアウト数、多い順
```

すべて終了済みワークアウト(`endedAt !== null`)だけを対象にする。週は月曜始まり(`calc.ts` の `startOfWeek`)。日付キーは `calc.ts` の `toDateKey`。

## テスト

- `domain/stats`:連続日数(今日あり/今日なしで昨日あり/途切れ/0)、最長、カレンダー(5行×7列、最後の行に今日、未来の印)、週ごとの回数と距離(週の境界、12件、未終了を除く)、体重の期間と変化、種目の値(タイプ別)、自己ベスト(同値は最初)、自己ベスト更新(初記録を除く、前より大きいときだけ)、部位バランス(複数部位への計上、28日より前を除く、`poseKey` なしを除く)
- 画面:記録なしの案内文/記録ありで連続日数・体重の最新値・自己ベストが出る/期間ボタンで `aria-pressed` が切り替わる/種目を切り替えると自己ベストの表示が変わる/タブ「記録」から `/stats` が開き「一覧」で履歴に移れる
- 終了の流れ:セットを記録して「終了」→ 詳細画面に「おつかれさまでした」。前回より多い回数なら「自己ベスト更新」
- ホーム:連続日数の表示
- グラフ部品:点・棒の数、`aria-label`、タップで値の行が変わる

## 完了条件

- 記録がある状態で5つのセクションがすべて表示され、記録がない状態でも崩れず案内文が出る
- ワークアウト終了後に自己ベスト更新が分かる
- 幅 360px のスマホ画面で、ラベルの重なりやはみ出しがない(ブラウザで目視確認)
- 既存のデータを変更しない。自動テスト、ビルド、lint がすべて通る
