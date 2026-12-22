import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import System from './System'
import '../styles.css'
import '../look/proof.css'
import './system.css'

createRoot(document.getElementById('root')!).render(<StrictMode><System /></StrictMode>)
