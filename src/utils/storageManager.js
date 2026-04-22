/**
 * Storage Manager - Handle saving and loading floor plans from localStorage
 */

const STORAGE_KEY_PREFIX = 'architect_design_'
const STORAGE_DESIGNS_KEY = 'architect_all_designs'

/**
 * Save a design to localStorage
 * @param {string} designName - Name of the design
 * @param {Object} layout - The layout object to save
 * @param {Object} formData - The form data used to create this layout
 * @returns {boolean} - true if saved successfully
 */
export const saveDesign = (designName, layout, formData) => {
  try {
    const design = {
      id: Date.now(),
      name: designName,
      timestamp: new Date().toISOString(),
      layout,
      formData
    }
    
    localStorage.setItem(STORAGE_KEY_PREFIX + design.id, JSON.stringify(design))
    
    // Update designs list
    const designs = getDesignsList()
    designs.push({
      id: design.id,
      name: designName,
      timestamp: design.timestamp,
      bhk: formData.bhk,
      area: formData.area
    })
    localStorage.setItem(STORAGE_DESIGNS_KEY, JSON.stringify(designs))
    
    return true
  } catch (error) {
    console.error('Error saving design:', error)
    return false
  }
}

/**
 * Load a design from localStorage
 * @param {string} designId - The ID of the design to load
 * @returns {Object|null} - The design object or null if not found
 */
export const loadDesign = (designId) => {
  try {
    const designStr = localStorage.getItem(STORAGE_KEY_PREFIX + designId)
    if (!designStr) return null
    return JSON.parse(designStr)
  } catch (error) {
    console.error('Error loading design:', error)
    return null
  }
}

/**
 * Get list of all saved designs
 * @returns {Array} - Array of design metadata
 */
export const getDesignsList = () => {
  try {
    const designsStr = localStorage.getItem(STORAGE_DESIGNS_KEY)
    return designsStr ? JSON.parse(designsStr) : []
  } catch (error) {
    console.error('Error getting designs list:', error)
    return []
  }
}

/**
 * Delete a design from localStorage
 * @param {string} designId - The ID of the design to delete
 * @returns {boolean} - true if deleted successfully
 */
export const deleteDesign = (designId) => {
  try {
    localStorage.removeItem(STORAGE_KEY_PREFIX + designId)
    
    // Update designs list
    const designs = getDesignsList().filter(d => d.id !== parseInt(designId))
    localStorage.setItem(STORAGE_DESIGNS_KEY, JSON.stringify(designs))
    
    return true
  } catch (error) {
    console.error('Error deleting design:', error)
    return false
  }
}

/**
 * Export design as JSON string
 * @param {Object} design - The design object to export
 * @returns {string} - JSON string of the design
 */
export const exportDesignAsJSON = (design) => {
  return JSON.stringify(design, null, 2)
}

/**
 * Import design from JSON string
 * @param {string} jsonString - JSON string representing a design
 * @returns {Object|null} - The imported design or null if invalid
 */
export const importDesignFromJSON = (jsonString) => {
  try {
    const design = JSON.parse(jsonString)
    if (design.layout && design.formData) {
      return design
    }
    return null
  } catch (error) {
    console.error('Error importing design:', error)
    return null
  }
}

/**
 * Clear all designs from localStorage
 * @returns {boolean} - true if cleared successfully
 */
export const clearAllDesigns = () => {
  try {
    const designs = getDesignsList()
    designs.forEach(design => {
      localStorage.removeItem(STORAGE_KEY_PREFIX + design.id)
    })
    localStorage.removeItem(STORAGE_DESIGNS_KEY)
    return true
  } catch (error) {
    console.error('Error clearing designs:', error)
    return false
  }
}
