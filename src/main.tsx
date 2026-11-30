import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { ensureSeeded } from './db/seed'
import './index.css'
ensureSeeded().finally(() => { createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>) })
