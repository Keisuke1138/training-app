import CoachPage from './features/coach/CoachPage'
import StatsPage from './features/stats/StatsPage'
import PlanPage from './features/plan/PlanPage'
import RoutineEditPage from './features/plan/RoutineEditPage'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import TabBar from './ui/TabBar'
import HomePage from './features/home/HomePage'
import SessionPage from './features/session/SessionPage'
import HistoryPage from './features/history/HistoryPage'
import WorkoutDetailPage from './features/history/WorkoutDetailPage'
import ExercisesPage from './features/exercises/ExercisesPage'
import BodyPage from './features/body/BodyPage'
import SettingsPage from './features/settings/SettingsPage'
import FocusPage from './features/focus/FocusPage'

function Layout() {
  const location = useLocation()
  return (
    <main className="mx-auto min-h-screen max-w-md bg-slate-900 p-4 pb-20 text-slate-100">
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/coach" element={<CoachPage />} />
      <Route path="/plan" element={<PlanPage />} />
      <Route path="/focus" element={<FocusPage />} />
      <Route path="/plan/routines/:id" element={<RoutineEditPage />} />
      <Route path="/session" element={<SessionPage />} />
      <Route path="/stats" element={<StatsPage />} />
      <Route path="/history" element={<HistoryPage />} />
      <Route path="/history/:workoutId" element={<WorkoutDetailPage />} />
      <Route path="/exercises" element={<ExercisesPage />} />
      <Route path="/body" element={<BodyPage />} />
      <Route path="/settings" element={<SettingsPage />} />
    </Routes>
    {location.pathname !== '/session' && <TabBar />}
    </main>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Layout />
    </HashRouter>
  )
}
