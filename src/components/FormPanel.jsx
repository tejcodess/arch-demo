import React, { useState } from 'react'
import { getMaterialList } from '../utils/materialPresets'

const FormPanel = ({ onGenerate }) => {
  const materialList = getMaterialList()
  const [formData, setFormData] = useState({
    bhk: '2',
    rooms: {
      living: true,
      kitchen: true,
      bedroom: true,
      bathroom: true,
      balcony: false
    },
    area: 1000,
    style: 'modern',
    material: 'paint'
  })

  const handleBHKChange = (e) => {
    const bhk = e.target.value
    let rooms = { ...formData.rooms }
    
    // Auto-adjust rooms based on BHK
    if (bhk === '1') {
      rooms.bedroom = true
    } else if (bhk === '2') {
      rooms.bedroom = true
    } else if (bhk === '3') {
      rooms.bedroom = true
    }
    
    setFormData({ ...formData, bhk, rooms })
  }

  const handleRoomToggle = (room) => {
    setFormData({
      ...formData,
      rooms: {
        ...formData.rooms,
        [room]: !formData.rooms[room]
      }
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onGenerate(formData)
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>🏠 Instant Walkthrough</h2>
      <p style={{ fontSize: '12px', color: '#aaa', marginBottom: '15px' }}>
        Generate 3D walkthrough in seconds
      </p>
      
      <div className="form-group">
        <label>BHK Type</label>
        <select value={formData.bhk} onChange={handleBHKChange}>
          <option value="1">1 BHK</option>
          <option value="2">2 BHK</option>
          <option value="3">3 BHK</option>
        </select>
      </div>
      
      <div className="form-group">
        <label>Area (sq ft)</label>
        <input 
          type="number" 
          value={formData.area}
          onChange={(e) => setFormData({...formData, area: parseInt(e.target.value) || 0})}
          step="100"
          min="300"
          max="5000"
        />
      </div>
      
      <div className="form-group">
        <label>Style</label>
        <select value={formData.style} onChange={(e) => setFormData({...formData, style: e.target.value})}>
          <option value="modern">Modern</option>
          <option value="classic">Classic</option>
          <option value="minimal">Minimal</option>
          <option value="industrial">Industrial</option>
        </select>
      </div>
      
      <div className="form-group">
        <label>Material</label>
        <select value={formData.material} onChange={(e) => setFormData({...formData, material: e.target.value})}>
          {materialList.map((material) => (
            <option key={material.id} value={material.id}>
              {material.name} - {material.description}
            </option>
          ))}
        </select>
      </div>
      
      <h3>Rooms (Optional)</h3>
      <div className="checkbox-group">
        <label>
          <input 
            type="checkbox" 
            checked={formData.rooms.living}
            onChange={() => handleRoomToggle('living')}
          />
          Living
        </label>
        <label>
          <input 
            type="checkbox" 
            checked={formData.rooms.kitchen}
            onChange={() => handleRoomToggle('kitchen')}
          />
          Kitchen
        </label>
        <label>
          <input 
            type="checkbox" 
            checked={formData.rooms.bedroom}
            onChange={() => handleRoomToggle('bedroom')}
          />
          Bedroom
        </label>
        <label>
          <input 
            type="checkbox" 
            checked={formData.rooms.bathroom}
            onChange={() => handleRoomToggle('bathroom')}
          />
          Bathroom
        </label>
        <label>
          <input 
            type="checkbox" 
            checked={formData.rooms.balcony}
            onChange={() => handleRoomToggle('balcony')}
          />
          Balcony
        </label>
      </div>
      
      <button type="submit" className="generate-btn">
        🚀 Generate Walkthrough
      </button>
      
      <p style={{ fontSize: '10px', color: '#666', marginTop: '15px', textAlign: 'center' }}>
        WASD to move • Mouse to look around
      </p>
    </form>
  )
}

export default FormPanel
