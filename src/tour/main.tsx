import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../look'
import '../styles.css'
import '../look/proof.css'
import '../look/site.css'
import '../look/policy.css'
import Tour from './Tour'
import './tour.css'

createRoot(document.getElementById('root')!).render(<StrictMode><Tour /></StrictMode>)
