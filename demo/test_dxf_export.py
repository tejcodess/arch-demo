#!/usr/bin/env python
"""Test DXF export endpoint"""

import requests
import json

# Create test layout (same as from 2BHK template)
layout = {
    'total_width': 8,
    'total_height': 8.5,
    'rooms': [
        {'id': 'living_room', 'name': 'Living Room', 'x': 0, 'y': 0, 'width': 5, 'height': 4},
        {'id': 'kitchen', 'name': 'Kitchen', 'x': 5, 'y': 0, 'width': 3, 'height': 4},
        {'id': 'master_bedroom', 'name': 'Master Bedroom', 'x': 0, 'y': 4, 'width': 4, 'height': 4.5},
        {'id': 'bedroom_2', 'name': 'Bedroom 2', 'x': 4, 'y': 4, 'width': 4, 'height': 4.5}
    ]
}

print("Testing DXF export endpoint...")
print(f"Layout: {layout['total_width']}x{layout['total_height']} with {len(layout['rooms'])} rooms\n")

try:
    response = requests.post('http://localhost:5000/api/export_dxf', json={'layout': layout})
    print(f'Status Code: {response.status_code}')
    print(f'Content-Type: {response.headers.get("Content-Type")}')
    print(f'File Size: {len(response.content)} bytes')
    
    if response.status_code == 200:
        # Save to file
        with open('test_export.dxf', 'wb') as f:
            f.write(response.content)
        print('\n✅ SUCCESS: DXF file generated and saved to test_export.dxf')
        print('   Rooms exported:')
        for room in layout['rooms']:
            print(f'   - {room["name"]}: {room["width"]}m × {room["height"]}m at ({room["x"]}, {room["y"]})')
    else:
        print(f'\n❌ ERROR: {response.text}')
except Exception as e:
    print(f'\n❌ Connection Error: {str(e)}')
    print('   Make sure Flask server is running on http://localhost:5000')
