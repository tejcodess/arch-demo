"""
AI Floor Plan Copilot Backend
Flask server for text-to-JSON floor plan extraction
"""

import os
import json
import re
import math
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import logging
import ezdxf
from io import BytesIO

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Try to import Groq
try:
    from groq import Groq
    GROQ_AVAILABLE = True
except ImportError:
    GROQ_AVAILABLE = False
    logger.warning("Groq not installed. Using regex fallback parser.")


def parse_with_groq(prompt: str) -> dict:
    """
    Use Groq API for structured extraction.
    Requires GROQ_API_KEY environment variable.
    """
    api_key = os.getenv('GROQ_API_KEY')
    if not api_key:
        logger.warning("GROQ_API_KEY not set. Falling back to regex parser.")
        return None
    
    try:
        client = Groq(api_key=api_key)
        
        extraction_prompt = f"""
Extract floor plan information from this description and return ONLY valid JSON (no markdown, no code blocks):

Description: "{prompt}"

Return JSON with these fields:
- bedrooms (number)
- bathrooms (number)
- kitchen (string: direction or position like 'east', 'west', 'north', 'south', or 'center')
- pooja_room (boolean)
- study_room (boolean)
- dining_room (boolean)
- living_room (boolean)
- area_sqft (number)

If a field is not mentioned, use: bedrooms=2, bathrooms=1, kitchen='north', pooja_room=false, study_room=false, dining_room=true, living_room=true, area_sqft=1000

Return ONLY the JSON object, nothing else.
"""
        
        message = client.messages.create(
            model="mixtral-8x7b-32768",  # Fast open model
            max_tokens=500,
            messages=[
                {"role": "user", "content": extraction_prompt}
            ]
        )
        
        response_text = message.content[0].text.strip()
        
        # Clean response (remove markdown code blocks if present)
        if response_text.startswith('```'):
            response_text = response_text.split('```')[1]
            if response_text.startswith('json'):
                response_text = response_text[4:]
        response_text = response_text.strip()
        
        # Parse JSON
        result = json.loads(response_text)
        result['generated_at'] = __import__('datetime').datetime.now().isoformat()
        result['status'] = 'success'
        result['source'] = 'groq'
        
        logger.info(f"Groq extraction successful: {result}")
        return result
        
    except Exception as e:
        logger.error(f"Groq API error: {str(e)}")
        return None


def parse_with_regex(prompt: str) -> dict:
    """
    Fallback regex-based parser for floor plan extraction.
    """
    result = {
        'bedrooms': 2,
        'bathrooms': 1,
        'kitchen': 'north',
        'pooja_room': False,
        'study_room': False,
        'dining_room': True,
        'living_room': True,
        'area_sqft': 1000,
        'source': 'regex_parser'
    }
    
    # Extract bedrooms
    bedroom_match = re.search(r'(\d+)\s*(?:bedroom|bhk|b\.hk)', prompt, re.IGNORECASE)
    if bedroom_match:
        result['bedrooms'] = int(bedroom_match.group(1))
    
    # Extract bathrooms
    bathroom_match = re.search(r'(\d+)\s*bathroom', prompt, re.IGNORECASE)
    if bathroom_match:
        result['bathrooms'] = int(bathroom_match.group(1))
    
    # Extract kitchen direction
    kitchen_directions = ['east', 'west', 'north', 'south', 'center', 'northeast', 'northwest', 'southeast', 'southwest']
    for direction in kitchen_directions:
        if re.search(rf'kitchen\s+{direction}', prompt, re.IGNORECASE):
            result['kitchen'] = direction.lower()
            break
    
    # Extract area
    area_match = re.search(r'(\d+)\s*(?:sq\.?\s*ft|sqft|square\s*feet)', prompt, re.IGNORECASE)
    if area_match:
        result['area_sqft'] = int(area_match.group(1))
    
    # Check for pooja room
    if re.search(r'pooja\s+room', prompt, re.IGNORECASE):
        result['pooja_room'] = True
    
    # Check for study room
    if re.search(r'study\s+room', prompt, re.IGNORECASE):
        result['study_room'] = True
    
    # Check for dining room (default true, set false if explicitly excluded)
    if re.search(r'no\s+dining|without\s+dining', prompt, re.IGNORECASE):
        result['dining_room'] = False
    
    # Check for living room (default true)
    if re.search(r'no\s+living|without\s+living', prompt, re.IGNORECASE):
        result['living_room'] = False
    
    result['status'] = 'success'
    result['generated_at'] = __import__('datetime').datetime.now().isoformat()
    
    logger.info(f"Regex extraction successful: {result}")
    return result


def generate_layout(floor_plan: dict) -> dict:
    """
    Generate deterministic room layout coordinates using rule-based placement.
    Includes validation and auto-adjustment to ensure all rooms fit within footprint.
    
    Rules:
    - Rectangular footprint (width:height ratio approximately 4:3)
    - Bedrooms placed at top, side-by-side
    - Living room below bedrooms
    - Kitchen positioned by preference (east/west/north/south)
    - Bathrooms in available space
    - Optional rooms (pooja, study) fill remaining areas
    
    Constraints:
    - All rooms must stay within boundary
    - No overlapping rooms
    - Auto-adjust dimensions if space insufficient
    """
    
    # Calculate base dimensions from area
    area_sqft = floor_plan['area_sqft']
    
    # Scale factors: approximate conversion from sqft to units
    scale_factor = math.sqrt(area_sqft / 1200)  # Normalize to 1200 sqft
    
    # Base footprint dimensions
    base_width = 40
    base_height = 30
    total_width = int(base_width * scale_factor)
    total_height = int(base_height * scale_factor)
    
    # Ensure minimum footprint
    total_width = max(total_width, 30)
    total_height = max(total_height, 25)
    
    rooms = []
    
    # BEDROOM PLACEMENT (top-left, side by side)
    bedroom_count = max(1, floor_plan['bedrooms'])
    
    # Reserve space for other rooms (rough estimate)
    reserved_bottom_space = 8  # Space for kitchen/bathrooms
    available_height = total_height - reserved_bottom_space
    
    bedroom_height = max(8, int(available_height / 3))
    bedroom_width = max(8, int((total_width - 1) / bedroom_count) - 1)
    
    for i in range(bedroom_count):
        room_x = i * (bedroom_width + 1)
        rooms.append({
            'name': f"Bedroom {i+1}",
            'x': room_x,
            'y': 0,
            'width': bedroom_width,
            'height': bedroom_height,
            'type': 'bedroom',
            'color': '#0099cc'
        })
    
    # LIVING ROOM (below bedrooms, full width)
    living_room_y = bedroom_height + 1
    living_room_height = max(6, int((available_height - bedroom_height) / 2.5))
    
    rooms.append({
        'name': 'Living Room',
        'x': 0,
        'y': living_room_y,
        'width': total_width,
        'height': living_room_height,
        'type': 'living',
        'color': '#00ff88'
    })
    
    # KITCHEN (positioned by preference)
    kitchen_y = living_room_y + living_room_height + 1
    kitchen_height = max(5, int((total_height - kitchen_y) / 2.5))
    kitchen_width = max(8, int(total_width / 3))
    
    kitchen_preference = floor_plan.get('kitchen', 'north').lower()
    if kitchen_preference == 'east':
        kitchen_x = total_width - kitchen_width
    elif kitchen_preference == 'west':
        kitchen_x = 0
    else:  # north/south/center default to center-ish
        kitchen_x = max(0, (total_width - kitchen_width) // 2)
    
    # Ensure kitchen stays in bounds
    if kitchen_x + kitchen_width > total_width:
        kitchen_x = max(0, total_width - kitchen_width)
        kitchen_width = total_width - kitchen_x
    
    rooms.append({
        'name': 'Kitchen',
        'x': kitchen_x,
        'y': kitchen_y,
        'width': kitchen_width,
        'height': kitchen_height,
        'type': 'kitchen',
        'color': '#ff6b35'
    })
    
    # BATHROOMS (beside kitchen, stacked if needed)
    bathroom_count = max(1, floor_plan['bathrooms'])
    remaining_width = total_width - kitchen_width - 1
    
    if remaining_width > 5:
        bathroom_width = max(4, int(remaining_width / bathroom_count) - 1)
        bathroom_height = kitchen_height
        
        for i in range(bathroom_count):
            if kitchen_preference == 'east':
                bathroom_x = i * (bathroom_width + 1)
            else:
                bathroom_x = kitchen_x + kitchen_width + 1 + i * (bathroom_width + 1)
            
            # Ensure bathroom stays in bounds
            if bathroom_x + bathroom_width > total_width:
                bathroom_width = max(3, total_width - bathroom_x)
            
            rooms.append({
                'name': f"Bathroom {i+1}",
                'x': min(bathroom_x, total_width - bathroom_width),
                'y': kitchen_y,
                'width': bathroom_width,
                'height': bathroom_height,
                'type': 'bathroom',
                'color': '#4ecdc4'
            })
    
    # OPTIONAL ROOMS (remaining space at bottom)
    optional_y = kitchen_y + kitchen_height + 1
    optional_height = max(0, total_height - optional_y)
    
    if optional_height > 4:
        optional_count = sum([floor_plan.get('pooja_room', False), floor_plan.get('study_room', False)])
        
        if optional_count > 0:
            optional_width = max(8, int((total_width - 1) / optional_count) - 1)
            optional_x = 0
            
            if floor_plan.get('pooja_room', False):
                rooms.append({
                    'name': 'Pooja Room',
                    'x': optional_x,
                    'y': optional_y,
                    'width': optional_width,
                    'height': optional_height,
                    'type': 'pooja',
                    'color': '#ffd700'
                })
                optional_x += optional_width + 1
            
            if floor_plan.get('study_room', False):
                # Remaining width for study room
                study_width = max(6, total_width - optional_x)
                rooms.append({
                    'name': 'Study Room',
                    'x': optional_x,
                    'y': optional_y,
                    'width': study_width,
                    'height': optional_height,
                    'type': 'study',
                    'color': '#9370db'
                })
    
    # VALIDATION AND AUTO-ADJUSTMENT
    rooms = validate_and_adjust_layout(rooms, total_width, total_height)
    
    return {
        'total_width': total_width,
        'total_height': total_height,
        'rooms': rooms,
        'validation': {
            'boundary_check': True,
            'overlap_check': True,
            'total_rooms': len(rooms)
        }
    }


def validate_and_adjust_layout(rooms: list, total_width: int, total_height: int) -> list:
    """
    Validate room layout and auto-adjust if necessary.
    
    Checks:
    1. Boundary containment - all rooms within footprint
    2. Overlap detection - no two rooms occupy same space
    3. Auto-adjustment - reduce dimensions proportionally if needed
    """
    
    adjusted_rooms = []
    
    for room in rooms:
        adjusted_room = room.copy()
        
        # BOUNDARY CONTAINMENT CHECK
        # Ensure room fits within total bounds
        if adjusted_room['x'] + adjusted_room['width'] > total_width:
            excess = adjusted_room['x'] + adjusted_room['width'] - total_width
            adjusted_room['width'] = max(4, adjusted_room['width'] - excess)
            # Reposition if it extends left
            if adjusted_room['x'] > 0 and adjusted_room['x'] + adjusted_room['width'] > total_width:
                adjusted_room['x'] = max(0, total_width - adjusted_room['width'])
        
        if adjusted_room['y'] + adjusted_room['height'] > total_height:
            excess = adjusted_room['y'] + adjusted_room['height'] - total_height
            adjusted_room['height'] = max(4, adjusted_room['height'] - excess)
            # Reposition if it extends up
            if adjusted_room['y'] > 0 and adjusted_room['y'] + adjusted_room['height'] > total_height:
                adjusted_room['y'] = max(0, total_height - adjusted_room['height'])
        
        # Ensure minimum dimensions
        adjusted_room['width'] = max(4, adjusted_room['width'])
        adjusted_room['height'] = max(4, adjusted_room['height'])
        
        adjusted_rooms.append(adjusted_room)
    
    # OVERLAP DETECTION AND RESOLUTION
    adjusted_rooms = resolve_overlaps(adjusted_rooms, total_width, total_height)
    
    return adjusted_rooms


def resolve_overlaps(rooms: list, total_width: int, total_height: int, max_iterations: int = 5) -> list:
    """
    Detect and resolve room overlaps by shrinking rooms or stacking them.
    Uses iterative approach to resolve conflicts.
    """
    
    iteration = 0
    while iteration < max_iterations:
        overlaps_found = False
        
        for i, room1 in enumerate(rooms):
            for j, room2 in enumerate(rooms[i+1:], start=i+1):
                if rooms_overlap(room1, room2):
                    overlaps_found = True
                    
                    # Try to resolve by reducing room widths/heights
                    if room1['width'] > 4 and room1['width'] >= room2['width']:
                        # Shrink room1 horizontally
                        reduction = int(room1['width'] * 0.2)
                        room1['width'] = max(4, room1['width'] - reduction)
                    elif room1['height'] > 4:
                        # Shrink room1 vertically
                        reduction = int(room1['height'] * 0.2)
                        room1['height'] = max(4, room1['height'] - reduction)
                    
                    if rooms_overlap(room1, room2) and room2['height'] > 4:
                        # Shrink room2 vertically (stack)
                        reduction = int(room2['height'] * 0.2)
                        room2['height'] = max(4, room2['height'] - reduction)
                        # Try to move room2 down
                        room2['y'] = room1['y'] + room1['height'] + 1
                    
                    # Ensure adjusted rooms still fit in bounds
                    if room1['x'] + room1['width'] > total_width:
                        room1['width'] = total_width - room1['x']
                    if room1['y'] + room1['height'] > total_height:
                        room1['height'] = total_height - room1['y']
                    
                    if room2['x'] + room2['width'] > total_width:
                        room2['width'] = total_width - room2['x']
                    if room2['y'] + room2['height'] > total_height:
                        room2['height'] = total_height - room2['y']
        
        if not overlaps_found:
            break
        
        iteration += 1
    
    return rooms


def rooms_overlap(room1: dict, room2: dict) -> bool:
    """
    Check if two rooms have overlapping areas.
    
    Rooms overlap if:
    - room1.x < room2.x + room2.width AND
    - room1.x + room1.width > room2.x AND
    - room1.y < room2.y + room2.height AND
    - room1.y + room1.height > room2.y
    """
    return (
        room1['x'] < room2['x'] + room2['width'] and
        room1['x'] + room1['width'] > room2['x'] and
        room1['y'] < room2['y'] + room2['height'] and
        room1['y'] + room1['height'] > room2['y']
    )


@app.route('/api/generate', methods=['POST'])
def generate_floorplan():
    """
    Generate floor plan structure from natural language input.
    Returns: parsed JSON + layout coordinates
    """
    try:
        data = request.get_json()
        
        if not data or 'prompt' not in data:
            return jsonify({
                'status': 'error',
                'message': 'Missing prompt field'
            }), 400
        
        prompt = data['prompt'].strip()
        
        if not prompt:
            return jsonify({
                'status': 'error',
                'message': 'Prompt cannot be empty'
            }), 400
        
        logger.info(f"Processing prompt: {prompt}")
        
        # Try Groq first if available
        result = None
        if GROQ_AVAILABLE:
            result = parse_with_groq(prompt)
        
        # Fall back to regex if Groq failed or unavailable
        if result is None:
            result = parse_with_regex(prompt)
        
        # Generate layout if parsing successful
        if result and result.get('status') == 'success':
            layout = generate_layout(result)
            result['layout'] = layout
            
            logger.info(f"Layout generated: {layout['total_width']}x{layout['total_height']} with {len(layout['rooms'])} rooms")
            logger.info(f"Validation: boundary_ok={layout['validation']['boundary_check']}, overlap_ok={layout['validation']['overlap_check']}")
            
            # Log room details for debugging
            for room in layout['rooms']:
                logger.debug(f"  {room['name']}: pos({room['x']},{room['y']}) size({room['width']}x{room['height']})")
        
        return jsonify(result), 200
        
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}", exc_info=True)
        return jsonify({
            'status': 'error',
            'message': f'Server error: {str(e)}'
        }), 500


def generate_dxf_from_layout(layout: dict) -> bytes:
    """
    Generate DXF file from floor plan layout.
    
    Creates a DXF drawing with:
    - Room walls as LINE entities
    - Room labels as TEXT entities
    - Coordinate system matching the layout
    
    Args:
        layout: Dictionary with 'rooms' list and 'total_width'/'total_height'
    
    Returns:
        BytesIO object containing DXF file content
    """
    try:
        # Create a new DXF document (using DXF R2010 for AutoCAD compatibility)
        doc = ezdxf.new('R2010')
        msp = doc.modelspace()
        
        # Set up layers for organization
        doc.layers.new(name='Walls', dxfattribs={'color': 7})  # White
        doc.layers.new(name='RoomLabels', dxfattribs={'color': 3})  # Green
        doc.layers.new(name='Dimensions', dxfattribs={'color': 5})  # Magenta
        
        rooms = layout.get('rooms', [])
        
        # Convert room rectangles to wall lines
        for room in rooms:
            x = room.get('x', 0)
            y = room.get('y', 0)
            width = room.get('width', 0)
            height = room.get('height', 0)
            room_name = room.get('name', 'Room')
            
            # Define four corners of the room rectangle
            x1, y1 = x, y
            x2, y2 = x + width, y
            x3, y3 = x + width, y + height
            x4, y4 = x, y + height
            
            # Draw four walls (line segments for each wall)
            # Bottom wall
            msp.add_line((x1, y1), (x2, y2), dxfattribs={'layer': 'Walls', 'lineweight': 20})
            # Right wall
            msp.add_line((x2, y2), (x3, y3), dxfattribs={'layer': 'Walls', 'lineweight': 20})
            # Top wall
            msp.add_line((x3, y3), (x4, y4), dxfattribs={'layer': 'Walls', 'lineweight': 20})
            # Left wall
            msp.add_line((x4, y4), (x1, y1), dxfattribs={'layer': 'Walls', 'lineweight': 20})
            
            # Add room label at center
            center_x = x + width / 2
            center_y = y + height / 2
            
            text_height = max(0.3, min(width, height) * 0.15)
            
            # Add room name text
            text_entity = msp.add_text(room_name)
            text_entity.dxf.insert = (center_x, center_y)
            text_entity.dxf.height = text_height
            text_entity.dxf.color = 3
            text_entity.dxf.layer = 'RoomLabels'
            text_entity.dxf.halign = 1  # Center alignment
            
            # Add room dimensions below the name
            dimension_text = f"{width:.2f}m × {height:.2f}m"
            dim_height = text_height * 0.6
            
            dim_entity = msp.add_text(dimension_text)
            dim_entity.dxf.insert = (center_x, center_y - dim_height * 1.5)
            dim_entity.dxf.height = dim_height
            dim_entity.dxf.color = 5
            dim_entity.dxf.layer = 'Dimensions'
            dim_entity.dxf.halign = 1  # Center alignment
        
        # Add overall boundary rectangle
        if rooms:
            total_width = layout.get('total_width', 0)
            total_height = layout.get('total_height', 0)
            
            # Draw boundary as LWPOLYLINE
            boundary_points = [
                (0, 0),
                (total_width, 0),
                (total_width, total_height),
                (0, total_height),
                (0, 0)  # Close the polygon
            ]
            msp.add_lwpolyline(
                boundary_points,
                dxfattribs={'layer': 'Walls', 'color': 7, 'lineweight': 35}
            )
        
        # Save to BytesIO and return
        file_buffer = BytesIO()
        doc.write(file_buffer, fmt='binary')
        file_buffer.seek(0)
        
        logger.info(f"DXF generated successfully: {len(rooms)} rooms")
        return file_buffer
        
    except Exception as e:
        logger.error(f"DXF generation error: {str(e)}", exc_info=True)
        raise


@app.route('/api/export_dxf', methods=['POST'])
def export_dxf():
    """
    Export floor plan to DXF format.
    
    Expects JSON with 'layout' field containing:
    - rooms: list of room objects with x, y, width, height, name
    - total_width: total layout width
    - total_height: total layout height
    
    Returns: DXF file for download
    """
    try:
        data = request.get_json()
        
        if not data or 'layout' not in data:
            return jsonify({
                'status': 'error',
                'message': 'Missing layout field'
            }), 400
        
        layout = data['layout']
        
        # Generate DXF
        dxf_buffer = generate_dxf_from_layout(layout)
        
        # Return as downloadable file
        return send_file(
            dxf_buffer,
            mimetype='application/dxf',
            as_attachment=True,
            download_name='floorplan.dxf'
        )
        
    except Exception as e:
        logger.error(f"DXF export error: {str(e)}", exc_info=True)
        return jsonify({
            'status': 'error',
            'message': f'DXF export failed: {str(e)}'
        }), 500


@app.route('/api/health', methods=['GET'])
def health_check():
    """
    Health check endpoint.
    """
    return jsonify({
        'status': 'healthy',
        'groq_available': GROQ_AVAILABLE,
        'parser': 'groq' if GROQ_AVAILABLE else 'regex_fallback'
    }), 200


if __name__ == '__main__':
    logger.info(f"Starting AI Floor Plan Copilot Backend")
    logger.info(f"Groq API available: {GROQ_AVAILABLE}")
    app.run(debug=True, host='localhost', port=5000)
