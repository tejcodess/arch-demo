import React, { useState, Suspense, lazy } from 'react'
import FormPanel from './components/FormPanel'
import Instructions from './components/Instructions'
import { layoutGenerator } from './engines/layoutGenerator'
import { saveDesign, loadDesign, getDesignsList, deleteDesign } from './utils/storageManager'
import { generatePDFReport } from './utils/pdfExporter'
import './App.css'

// Lazy load Three.js canvas for performance
const ThreeCanvas = lazy(() => import('./components/ThreeCanvas'))

function App() {
  const [layout, setLayout] = useState(null)
  const [formData, setFormData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showInstructions, setShowInstructions] = useState(true)
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [showLoadModal, setShowLoadModal] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [savedDesigns, setSavedDesigns] = useState(getDesignsList())

  const generateLayout = (formDataInput) => {
    setLoading(true)
    setFormData(formDataInput)
    
    // Simulate layout generation (under 30ms, not 30 seconds!)
    setTimeout(() => {
      const newLayout = layoutGenerator(formDataInput)
      setLayout(newLayout)
      setLoading(false)
      
      // Hide instructions after first generation
      if (showInstructions) setShowInstructions(false)
    }, 50)
  }

  const handleSave = () => {
    if (layout && formData && saveName.trim()) {
      if (saveDesign(saveName, layout, formData)) {
        setSavedDesigns(getDesignsList())
        setSaveName('')
        setShowSaveModal(false)
        alert(`Design "${saveName}" saved successfully!`)
      } else {
        alert('Failed to save design')
      }
    }
  }

  const handleLoad = (designId) => {
    const design = loadDesign(designId)
    if (design) {
      setFormData(design.formData)
      setLayout(design.layout)
      setShowLoadModal(false)
      if (showInstructions) setShowInstructions(false)
    }
  }

  const handleDelete = (designId) => {
    if (confirm('Are you sure you want to delete this design?')) {
      if (deleteDesign(designId)) {
        setSavedDesigns(getDesignsList())
      }
    }
  }

  return (
    <div className="app">
      {/* Control Panel - Always on top left */}
      <div className="control-panel">
        <FormPanel onGenerate={generateLayout} />
        
        {/* Save/Load buttons */}
        {layout && (
          <div style={{ marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #ddd' }}>
            <button 
              onClick={() => setShowSaveModal(true)}
              style={{
                width: '100%',
                padding: '8px 12px',
                marginBottom: '8px',
                backgroundColor: '#4CAF50',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 'bold'
              }}
            >
              💾 Save Design
            </button>
            <button 
              onClick={() => setShowLoadModal(true)}
              style={{
                width: '100%',
                padding: '8px 12px',
                marginBottom: '8px',
                backgroundColor: '#2196F3',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 'bold'
              }}
            >
              📂 Load Design ({savedDesigns.length})
            </button>
            <button 
              onClick={() => {
                const designName = `${formData.bhk}BHK_${new Date().getTime()}`
                generatePDFReport(layout, formData, designName)
              }}
              style={{
                width: '100%',
                padding: '8px 12px',
                backgroundColor: '#FF9800',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 'bold'
              }}
            >
              📄 Export PDF
            </button>
          </div>
        )}
      </div>
      
      {/* Save Modal */}
      {showSaveModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            maxWidth: '400px',
            width: '90%'
          }}>
            <h3>Save Design</h3>
            <input
              type="text"
              placeholder="Enter design name..."
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSave()}
              style={{
                width: '100%',
                padding: '10px',
                marginBottom: '15px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                boxSizing: 'border-box'
              }}
              autoFocus
            />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={handleSave}
                style={{
                  flex: 1,
                  padding: '10px',
                  backgroundColor: '#4CAF50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Save
              </button>
              <button
                onClick={() => setShowSaveModal(false)}
                style={{
                  flex: 1,
                  padding: '10px',
                  backgroundColor: '#999',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Load Modal */}
      {showLoadModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '70vh',
            overflowY: 'auto'
          }}>
            <h3>Load Design</h3>
            {savedDesigns.length === 0 ? (
              <p style={{ color: '#999', textAlign: 'center', padding: '20px' }}>No saved designs yet</p>
            ) : (
              <div>
                {savedDesigns.map((design) => (
                  <div
                    key={design.id}
                    style={{
                      padding: '12px',
                      marginBottom: '10px',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 'bold' }}>{design.name}</div>
                      <div style={{ fontSize: '12px', color: '#999' }}>
                        {design.bhk} BHK • {design.area} sq ft • {new Date(design.timestamp).toLocaleDateString()}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button
                        onClick={() => handleLoad(design.id)}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: '#2196F3',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '12px'
                        }}
                      >
                        Load
                      </button>
                      <button
                        onClick={() => handleDelete(design.id)}
                        style={{
                          padding: '6px 12px',
                          backgroundColor: '#f44336',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '12px'
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => setShowLoadModal(false)}
              style={{
                width: '100%',
                padding: '10px',
                marginTop: '15px',
                backgroundColor: '#999',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
      
      {/* Instructions overlay - shows first time only */}
      {showInstructions && (
        <Instructions onClose={() => setShowInstructions(false)} />
      )}
      
      {/* Loading indicator */}
      {loading && (
        <div className="loading-overlay">
          <div className="loading-spinner"></div>
          <p>Generating 3D space...</p>
        </div>
      )}
      
      {/* 3D Canvas */}
      <Suspense fallback={<div className="fallback">Loading 3D Engine...</div>}>
        <ThreeCanvas layout={layout} />
      </Suspense>
    </div>
  )
}

export default App
