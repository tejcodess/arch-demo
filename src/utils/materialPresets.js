/**
 * Material Presets - Define different material styles for floors, walls, and furniture
 */

export const MATERIAL_PRESETS = {
  concrete: {
    name: 'Concrete',
    description: 'Modern concrete look',
    wallColor: '#a0a0a0',
    floorColor: '#888888',
    furnitureColors: {
      sofa: '#555555',
      bed: '#666666',
      table: '#777777'
    },
    roughness: 0.8,
    metalness: 0.1
  },
  wood: {
    name: 'Wood',
    description: 'Warm wood finish',
    wallColor: '#d2b48c',
    floorColor: '#8b4513',
    furnitureColors: {
      sofa: '#a0522d',
      bed: '#cd853f',
      table: '#daa520'
    },
    roughness: 0.6,
    metalness: 0.0
  },
  marble: {
    name: 'Marble',
    description: 'Luxury marble',
    wallColor: '#f0f8ff',
    floorColor: '#e6e6fa',
    furnitureColors: {
      sofa: '#d4d4d4',
      bed: '#dcdcdc',
      table: '#e8e8e8'
    },
    roughness: 0.2,
    metalness: 0.3
  },
  brick: {
    name: 'Brick',
    description: 'Classic brick',
    wallColor: '#c1440e',
    floorColor: '#8b5a3c',
    furnitureColors: {
      sofa: '#8b4513',
      bed: '#a0522d',
      table: '#cd853f'
    },
    roughness: 0.9,
    metalness: 0.0
  },
  paint: {
    name: 'Paint',
    description: 'Clean painted walls',
    wallColor: '#e8e0d5',
    floorColor: '#d4c4b0',
    furnitureColors: {
      sofa: '#6B8E7B',
      bed: '#4A6B5D',
      table: '#8B7D6B'
    },
    roughness: 0.5,
    metalness: 0.1
  }
}

export const getMaterialPreset = (materialType) => {
  return MATERIAL_PRESETS[materialType] || MATERIAL_PRESETS.paint
}

export const getMaterialList = () => {
  return Object.entries(MATERIAL_PRESETS).map(([key, value]) => ({
    id: key,
    name: value.name,
    description: value.description
  }))
}
