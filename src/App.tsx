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
