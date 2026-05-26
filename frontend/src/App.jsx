import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import Equipment from './pages/Equipment'
import Analysis from './pages/Analysis'
import Charts from './pages/Charts'
import Reports from './pages/Reports'
import ChatPage from './pages/ChatPage'
import Settings from './pages/Settings'
import './index.css'

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [systemStatus, setSystemStatus] = useState({ connected: false, provider: 'mock' })

  useEffect(() => {
    fetch('/api/llm/status')
      .then(r => r.json())
      .then(data => setSystemStatus(data))
      .catch(() => {})
  }, [])

  return (
    <Router>
      <div style={{ display: 'flex', minHeight: '100vh', background: '#0f172a' }}>
        <Sidebar 
          isOpen={sidebarOpen} 
          onToggle={() => setSidebarOpen(!sidebarOpen)}
          systemStatus={systemStatus}
        />
        <main style={{ 
          flex: 1, 
          marginLeft: sidebarOpen ? '260px' : '70px',
          transition: 'margin-left 0.3s ease',
          overflow: 'auto',
          minHeight: '100vh',
        }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/equipment" element={<Equipment />} />
            <Route path="/analysis" element={<Analysis />} />
            <Route path="/charts" element={<Charts />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </Router>
  )
}

export default App
