// Import templates
import { oneBHKTemplates } from '../templates/oneBHK'
import { twoBHKTemplates } from '../templates/twoBHK'
import { threeBHKTemplates } from '../templates/threeBHK'
import { getMaterialPreset } from '../utils/materialPresets'

export const layoutGenerator = (formData) => {
  const { bhk, rooms, area, style, material } = formData
  
  // Calculate scale factor based on area
  const baseArea = 1000 // sq ft reference
  const scale = Math.sqrt(area / baseArea)
  
  // Select template based on BHK
  let template
  switch(bhk) {
    case '1':
      template = selectTemplate(oneBHKTemplates, rooms, style)
      break
    case '2':
      template = selectTemplate(twoBHKTemplates, rooms, style)
      break
    case '3':
      template = selectTemplate(threeBHKTemplates, rooms, style)
      break
    default:
      template = twoBHKTemplates[0]
  }
  
  // Scale coordinates (map 2D floor plan y to 3D z)
  const scaledRooms = template.rooms.map(room => ({
    ...room,
    x: room.x * scale,
    y: room.y * scale,  // Keep y for 2D floor plan reference
    width: room.width * scale,
    height: room.height * scale,
    enabled: rooms[room.type] !== false // Enable if not explicitly disabled
  }))
  
  // Generate furniture placement
  const furniture = generateFurniture(scaledRooms, style, material)
  
  return {
    bhk,
    style,
    material: material || 'paint',
    width: template.width * scale,
    height: template.height * scale,
    rooms: scaledRooms,
    furniture,
    scale
  }
}

// Select appropriate template based on room preferences
const selectTemplate = (templates, rooms, style) => {
  // Simple priority: prefer templates that match enabled rooms
  let bestTemplate = templates[0]
  let bestScore = -1
  
  for (const template of templates) {
    let score = 0
    for (const room of template.rooms) {
      if (rooms[room.type]) score++
    }
    if (score > bestScore) {
      bestScore = score
      bestTemplate = template
    }
  }
  
  return bestTemplate
}

// Generate furniture based on room layout
const generateFurniture = (rooms, style, material) => {
  const furniture = []
  
  // Get material preset
  const materialPreset = getMaterialPreset(material)
  const colorSet = materialPreset.furnitureColors
  
  rooms.forEach(room => {
    if (!room.enabled) return
    
    switch(room.type) {
      case 'living':
        // Sofa
        furniture.push({
          type: 'sofa',
          width: 1.8 * room.width / 4,
          height: 0.8,
          depth: 0.9,
          x: room.x + room.width * 0.3,
          y: 0.4,
          z: room.y + room.height * 0.6,
          color: colorSet.sofa
        })
        // Coffee table
        furniture.push({
          type: 'table',
          width: 1.2,
          height: 0.5,
          depth: 0.8,
          x: room.x + room.width * 0.5,
          y: 0.25,
          z: room.y + room.height * 0.5,
          color: colorSet.table
        })
        break
        
      case 'bedroom':
        // Bed
        furniture.push({
          type: 'bed',
          width: 1.5,
          height: 0.6,
          depth: 2.0,
          x: room.x + room.width * 0.5,
          y: 0.3,
          z: room.y + room.height * 0.7,
          color: colorSet.bed
        })
        // Nightstand
        furniture.push({
          type: 'nightstand',
          width: 0.5,
          height: 0.6,
          depth: 0.5,
          x: room.x + room.width * 0.7,
          y: 0.3,
          z: room.y + room.height * 0.8,
          color: colorSet.table
        })
        break
        
      case 'kitchen':
        // Counter
        furniture.push({
          type: 'counter',
          width: room.width * 0.8,
          height: 0.9,
          depth: 0.6,
          x: room.x + room.width * 0.5,
          y: 0.45,
          z: room.y + room.height * 0.2,
          color: '#D2B48C'
        })
        break
    }
  })
  
  return furniture
}
