import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import './look/proof.css'
import './look/site.css'
import './look/policy.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
