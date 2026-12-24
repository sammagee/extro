import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './components/App'
import './config/dayjs'
import './css/main.css'

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
