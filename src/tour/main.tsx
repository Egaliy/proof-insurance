import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../look'
import '../all.css'
import Tour from './Tour'
import './tour.css'
import './look.css'

createRoot(document.getElementById('root')!).render(<StrictMode><Tour /></StrictMode>)
