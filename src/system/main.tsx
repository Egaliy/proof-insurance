import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../look'
import '../styles.css'
import '../look/proof.css'
import '../look/policy.css'
import System from './System'
import './system.css'
import '../tour/look.css'

createRoot(document.getElementById('root')!).render(<StrictMode><System /></StrictMode>)
