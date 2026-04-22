/**
 * PDF Exporter - Generate PDF reports from floor plans
 */

import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

/**
 * Generate a PDF report from current layout
 * @param {Object} layout - The layout object
 * @param {Object} formData - The form data
 * @param {string} designName - Name of the design
 * @returns {Promise<void>}
 */
export const generatePDFReport = async (layout, formData, designName = 'floor_plan') => {
  try {
    // Get the canvas element
    const canvas = document.querySelector('canvas')
    if (!canvas) {
      alert('3D view not ready. Please try again.')
      return
    }

    // Create PDF document
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    })

    // Add title
    pdf.setFontSize(20)
    pdf.text('Floor Plan Report', 20, 20)

    // Add design information
    pdf.setFontSize(12)
    let yPos = 35

    pdf.text(`Design Name: ${designName}`, 20, yPos)
    yPos += 8
    pdf.text(`BHK: ${formData.bhk}`, 20, yPos)
    yPos += 8
    pdf.text(`Area: ${formData.area} sq ft`, 20, yPos)
    yPos += 8
    pdf.text(`Style: ${formData.style}`, 20, yPos)
    yPos += 8
    pdf.text(`Material: ${layout.material || 'paint'}`, 20, yPos)
    yPos += 15

    // Add room details
    pdf.setFontSize(14)
    pdf.text('Room Details:', 20, yPos)
    yPos += 10

    pdf.setFontSize(10)
    layout.rooms.forEach((room) => {
      if (room.enabled) {
        const width = (room.width * layout.scale).toFixed(2)
        const height = (room.height * layout.scale).toFixed(2)
        const area = (room.width * room.height * layout.scale * layout.scale).toFixed(2)
        
        pdf.text(`• ${room.name}: ${width}m × ${height}m (${area} sq m)`, 20, yPos)
        yPos += 7

        // Check if we need a new page
        if (yPos > 270) {
          pdf.addPage()
          yPos = 20
        }
      }
    })

    yPos += 10

    // Capture 3D canvas and add to PDF
    const canvasImage = canvas.toDataURL('image/png')
    const imgWidth = 170
    const imgHeight = (canvas.height / canvas.width) * imgWidth
    
    if (yPos + imgHeight > 280) {
      pdf.addPage()
      yPos = 20
    }

    pdf.addImage(canvasImage, 'PNG', 20, yPos, imgWidth, imgHeight)

    // Add generation timestamp
    const lastPage = pdf.internal.pages.length - 1
    pdf.setFontSize(8)
    pdf.text(
      `Generated on ${new Date().toLocaleString()}`,
      20,
      pdf.internal.pageSize.height - 10
    )

    // Save the PDF
    pdf.save(`${designName}.pdf`)
  } catch (error) {
    console.error('Error generating PDF:', error)
    alert('Failed to generate PDF. Please try again.')
  }
}

/**
 * Generate a simple 2D floor plan image
 * @param {Object} layout - The layout object
 * @returns {Promise<string>} - Data URL of the image
 */
export const generateFloorPlanImage = async (layout) => {
  // Create canvas for 2D floor plan
  const canvas = document.createElement('canvas')
  canvas.width = 400
  canvas.height = 400
  const ctx = canvas.getContext('2d')

  // Calculate bounds
  const bounds = calculateBounds(layout.rooms)
  const scale = 350 / Math.max(bounds.width, bounds.height)

  // Draw background
  ctx.fillStyle = '#f5f5f5'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Draw rooms
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = '#333333'
  ctx.lineWidth = 2

  layout.rooms.forEach((room) => {
    if (room.enabled) {
      const x = 25 + (room.x - bounds.minX) * scale
      const y = 25 + (room.y - bounds.minY) * scale
      const w = room.width * scale
      const h = room.height * scale

      ctx.fillRect(x, y, w, h)
      ctx.strokeRect(x, y, w, h)

      // Draw room name
      ctx.fillStyle = '#333333'
      ctx.font = 'bold 12px Arial'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(room.name, x + w / 2, y + h / 2)

      ctx.fillStyle = '#666666'
      ctx.font = '10px Arial'
      const width = (room.width * layout.scale).toFixed(1)
      const height = (room.height * layout.scale).toFixed(1)
      ctx.fillText(`${width}m × ${height}m`, x + w / 2, y + h / 2 + 15)
    }
  })

  return canvas.toDataURL('image/png')
}

/**
 * Calculate bounds of all rooms
 * @param {Array} rooms - Array of room objects
 * @returns {Object} - Bounds object with minX, minY, width, height
 */
const calculateBounds = (rooms) => {
  let minX = Infinity, minY = Infinity
  let maxX = -Infinity, maxY = -Infinity

  rooms.forEach((room) => {
    if (room.enabled) {
      minX = Math.min(minX, room.x)
      minY = Math.min(minY, room.y)
      maxX = Math.max(maxX, room.x + room.width)
      maxY = Math.max(maxY, room.y + room.height)
    }
  })

  return {
    minX,
    minY,
    width: maxX - minX,
    height: maxY - minY
  }
}
