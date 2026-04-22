import React, { useEffect, useState } from 'react'

const Instructions = ({ onClose }) => {
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    // Auto-hide after 10 seconds
    const timer = setTimeout(() => {
      setVisible(false)
      onClose()
    }, 10000)
    
    return () => clearTimeout(timer)
  }, [onClose])

  if (!visible) return null

  return (
    <div style={{
      position: 'fixed',
      bottom: '20px',
      right: '20px',
      background: 'rgba(0,0,0,0.85)',
      backdropFilter: 'blur(10px)',
      padding: '15px 20px',
      borderRadius: '12px',
      color: 'white',
      zIndex: 200,
      border: '1px solid #4CAF50',
      maxWidth: '280px',
      fontSize: '13px',
      pointerEvents: 'auto'
    }}>
      <button 
        onClick={() => {
          setVisible(false)
          onClose()
        }}
        style={{
          position: 'absolute',
          top: '8px',
          right: '12px',
          background: 'none',
          border: 'none',
          color: 'white',
          cursor: 'pointer',
          fontSize: '18px'
        }}
      >
        ×
      </button>
      <h4 style={{ margin: '0 0 10px 0' }}>🎮 Controls</h4>
      <ul style={{ margin: 0, paddingLeft: '20px' }}>
        <li><kbd>W A S D</kbd> - Move around</li>
        <li><kbd>Mouse</kbd> - Look around</li>
        <li><kbd>ESC</kbd> - Free cursor</li>
        <li>Click canvas to start</li>
      </ul>
      <p style={{ margin: '10px 0 0 0', fontSize: '11px', color: '#aaa' }}>
        Tip: Adjust room layout using left panel
      </p>
    </div>
  )
}

export default Instructions
