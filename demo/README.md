# AI Floor Plan Copilot - Frontend + Backend Prototype

A modern web application that converts natural language descriptions into structured floor plan data using AI or intelligent regex parsing.

## Architecture

- **Frontend**: Single HTML file with vanilla CSS/JavaScript
- **Backend**: Flask REST API with Groq AI or regex fallback parser
- **Communication**: JSON over HTTP

## Features

✅ Natural language floor plan description input  
✅ Intelligent extraction (bedrooms, bathrooms, kitchen direction, area, rooms, etc.)  
✅ Groq API integration (if configured)  
✅ Regex fallback parser (always available)  
✅ **Deterministic rule-based layout generation**  
✅ **SVG floor plan visualization**  
✅ Real-time JSON preview  
✅ Responsive design (desktop & mobile)  
✅ Blueprint-inspired dark UI  

## Quick Start

### Prerequisites

- Python 3.8+
- pip or conda
- Modern web browser

### 1. Install Dependencies

```bash
# Navigate to demo folder
cd demo

# Create virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install packages
pip install -r requirements.txt
```

### 2. Configure Groq API (Optional)

If you have a Groq API key and want to use AI-powered extraction:

```bash
# On Windows:
set GROQ_API_KEY=your_api_key_here

# On macOS/Linux:
export GROQ_API_KEY=your_api_key_here
```

Get a free API key at: https://console.groq.com

**If no API key is set, the app automatically uses the regex fallback parser (no internet required).**

### 3. Start the Backend

```bash
python app.py
```

You should see:
```
 * Running on http://localhost:5000
```

### 4. Open the Frontend

Open `index.html` in your browser:
```
file:///path/to/demo/index.html
```

Or use a simple HTTP server:
```bash
# Python 3
python -m http.server 8000

# Then open: http://localhost:8000/index.html
```

### 5. Test It

1. Enter a description like:
   ```
   2 bedroom house, 2 bathrooms, kitchen east, pooja room, 1200 sq ft
   ```

2. Click "Generate Plan"

3. See JSON output and room preview update in real-time

## How It Works

### End-to-End Flow

1. **User Input**: Enter natural language description (e.g., "2 BHK, kitchen east, 1200 sqft")
2. **Backend Parsing**: Regex or Groq AI extracts structured data
3. **Layout Generation**: Rule-based algorithm creates room coordinates
4. **SVG Rendering**: Frontend renders visual floor plan with colored rooms
5. **Live Preview**: JSON and blueprint update in real-time

### Architecture Flow

```
User Input (textarea)
    ↓
POST /api/generate
    ↓
Backend Processing:
  - Parse text (Groq or Regex)
  - Generate layout rules
  - Return JSON + coordinates
    ↓
Frontend Rendering:
  - Display JSON preview
  - Draw SVG floor plan
  - Show room details
```

### Backend Flow

1. **Receive Request**: POST `/api/generate` with user prompt
2. **Try Groq**: If API key available, use Groq API for extraction
3. **Fallback**: If Groq fails/unavailable, use regex parser
4. **Generate Layout**: Rule-based placement algorithm
5. **Return JSON**: Send structured floor plan data with coordinates
- `(\d+) bedroom` → bedrooms count
- `(\d+) bathroom` → bathrooms count  
- `kitchen (east|west|north|south)` → kitchen direction
- `pooja room` → boolean flag
- `(\d+) sq ft` → area

### Groq API

Uses `mixtral-8x7b-32768` model for intelligent extraction with natural language understanding.

## Layout Generation

The backend uses **deterministic rule-based placement** to generate floor plans with automatic boundary validation:

### Placement Rules

1. **Bedrooms**: Placed at top, side-by-side (scaled to footprint width)
2. **Living Room**: Positioned below bedrooms, full width
3. **Kitchen**: Positioned by preference
   - `east`: Kitchen on right side
   - `west`: Kitchen on left side
   - Other: Kitchen centered
4. **Bathrooms**: Placed beside kitchen
5. **Optional Rooms** (Pooja, Study): Fill remaining bottom space

### Validation & Auto-Adjustment

The layout engine includes three layers of validation:

1. **Boundary Containment**: 
   - All rooms must fit within the building footprint
   - Any room extending beyond bounds is automatically cropped
   - Minimum room size: 4x4 units

2. **Overlap Detection**:
   - Checks all room pairs for spatial overlap
   - Uses AABB (Axis-Aligned Bounding Box) collision detection
   - Automatically adjusts overlapping rooms

3. **Auto-Adjustment Strategy**:
   - Reduce dimensions proportionally when space is insufficient
   - Stack rooms vertically when horizontal space is limited
   - Reposition rooms to available space
   - Iterative resolution (up to 5 passes) to resolve conflicts

### Visualization

- **SVG rendering** in the blueprint preview panel
- **Color-coded rooms** (bedroom=cyan, living=green, kitchen=orange, etc.)
- **Room dimensions** shown inside each room
- **Grid background** for scale reference
- **Responsive** scaling based on total area

### Algorithm

```
1. Parse natural language → JSON metadata
2. Calculate scale factor from area_sqft
3. Generate room coordinates using rules
4. Validate boundaries and detect overlaps
5. Auto-adjust if needed (iterative)
6. Render SVG with colored rectangles + labels
```

## API Endpoints

### POST `/api/generate`

**Request:**
```json
{
  "prompt": "2 bedroom house, 2 bathrooms, kitchen east, pooja room, 1200 sq ft"
}
```

**Response:**
```json
{
  "status": "success",
  "bedrooms": 2,
  "bathrooms": 2,
  "kitchen": "east",
  "pooja_room": true,
  "study_room": false,
  "dining_room": true,
  "living_room": true,
  "area_sqft": 1200,
  "generated_at": "2026-04-23T15:30:45.123456",
  "source": "regex_parser",
  "layout": {
    "total_width": 38,
    "total_height": 29,
    "rooms": [
      {
        "name": "Bedroom 1",
        "x": 0,
        "y": 0,
        "width": 12,
        "height": 10,
        "type": "bedroom",
        "color": "#0099cc"
      },
      {
        "name": "Living Room",
        "x": 0,
        "y": 11,
        "width": 38,
        "height": 8,
        "type": "living",
        "color": "#00ff88"
      }
    ],
    "validation": {
      "boundary_check": true,
      "overlap_check": true,
      "total_rooms": 7
    }
  }
}
```

### Handling Space Constraints

When a room specification results in too many rooms or insufficient space:

- **Automatic Reduction**: Room dimensions shrink proportionally
- **Stacking**: Rooms stack vertically if horizontal space is limited
- **Minimum Size**: All rooms maintain minimum 4x4 unit footprint
- **Iterative Adjustment**: Layout engine resolves conflicts iteratively

**Example**: Requesting 5 bedrooms in a 1000 sqft space automatically reduces bedroom sizes to fit all rooms within bounds with no overlaps.

### Validation Metadata

The `validation` object in layout response confirms:
- `boundary_check`: All rooms fit within footprint
- `overlap_check`: No two rooms overlap
- `total_rooms`: Number of rooms generated

### GET `/api/health`

**Response:**
```json
{
  "status": "healthy",
  "groq_available": true,
  "parser": "groq"
}
```

## Troubleshooting

### "Connection refused" error

- Make sure Flask backend is running: `python app.py`
- Check that it's listening on `http://localhost:5000`

### Frontend not connecting to backend

- Ensure backend is running first
- Check browser console for CORS errors
- Verify API_URL in index.html matches Flask address

### Groq API errors

- Verify API key is set correctly
- Check internet connection
- App will automatically fall back to regex parser on error

### No response after clicking Generate

- Check Python console for error messages
- Look at browser Network tab for failed requests
- Ensure JSON is valid in the parser output

### Rooms extending beyond boundary

**This should not happen** - the validation engine automatically:
- Crops rooms that exceed footprint
- Adjusts dimensions proportionally
- Stacks rooms vertically if needed

If you see overlapping rooms in the SVG:
- Check browser console for layout errors
- Verify backend returned valid room coordinates
- Clear browser cache and reload

### Layout looks too compressed

This is normal behavior for:
- Small total area (e.g., 600 sqft)
- High room count (e.g., 5 bedrooms)
- The engine automatically reduces room sizes to fit all rooms

The validation ensures all rooms remain visible and don't overlap.

## Project Structure

```
demo/
├── index.html          # Frontend (single file)
├── app.py              # Flask backend
├── requirements.txt    # Python dependencies
└── README.md           # This file
```

## Next Steps (Phase 2)

- [ ] Implement DXF export
- [ ] Add visual floor plan rendering (SVG/Canvas)
- [ ] Store designs in database
- [ ] User authentication
- [ ] Design templates library
- [ ] Real CAD integration

## Development

### Adding New Fields

1. **Backend** (`app.py`): Add regex pattern to `parse_with_regex()`
2. **Groq Prompt**: Update extraction_prompt with new field
3. **Frontend** (`index.html`): Update room generation if needed

### Understanding Layout Validation

The validation process runs after room coordinates are generated:

**Step 1: Boundary Containment**
- Checks each room: `x + width <= total_width` and `y + height <= total_height`
- Crops rooms that exceed bounds
- Ensures minimum 4x4 unit dimensions

**Step 2: Overlap Detection & Resolution**
- Uses AABB (Axis-Aligned Bounding Box) collision detection
- Iteratively resolves conflicts (max 5 passes):
  1. Shrinks overlapping rooms by 20%
  2. Stacks rooms vertically
  3. Repositions as needed
- Maintains minimum dimensions throughout

**Step 3: Validation Metadata**
Returns confirmation:
- `boundary_check: true` - all rooms fit within footprint
- `overlap_check: true` - no two rooms overlap  
- `total_rooms: N` - number of successfully placed rooms

### Validation Test Cases

```
# Case 1: Normal 2BHK
"2 bedroom house, 2 bathrooms, kitchen east, 1200 sq ft"

# Case 2: Many bathrooms (size reduction)
"2 bedroom, 5 bathrooms, 1000 sq ft"

# Case 3: Small area (proportional shrinking)
"2 bedroom, 2 bathroom, 600 sq ft"

# Case 4: Large area (scaling up)
"2 bedroom, 2 bathroom, 2500 sq ft"

# Case 5: Optional rooms (stacking)
"2 bedroom, 2 bathroom, study room, pooja room, 1300 sq ft"
```

Monitor Python terminal for validation logs:
```
Layout generated: 38x29 with 7 rooms
Validation: boundary_ok=True, overlap_ok=True
  Bedroom 1: pos(0,0) size(12x10)
  Living Room: pos(0,11) size(38x8)
  ...
```

## Next Steps (Phase 3)

- [ ] DXF file export from layout data
- [ ] Interactive room resizing/dragging
- [ ] Furniture placement templates
- [ ] Multiple layout variants
- [ ] Database storage of designs
- [ ] User authentication & design sharing
- [ ] Real CAD integration

## Requirements

- **Runtime**: Python 3.8+
- **Backend**: Flask 2.3+, CORS support
- **Optional**: Groq SDK for AI parsing
- **Frontend**: Any modern browser (no JS frameworks)

## License

MIT

---

**Built with**: Flask, Groq API, Vanilla JavaScript, Pure CSS  
**Status**: Alpha - Layout generation & SVG rendering implemented
