import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'

// Monta la aplicación principal en el nodo raíz definido por Vite.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
