export const LAYOUT_2BHK = {
  name: "Standard 2BHK",
  totalArea: 75, // sq meters (approx 800 sqft)
  units: "meters",
  rooms: [
    {
      id: "living_room",
      name: "Living Room",
      x: 0,
      y: 0,
      width: 5,
      height: 4,
      doors: [
        // Main door on the North wall (y=0), 1.5m from the left corner
        { wall: "north", position: 1.5, width: 0.9 } 
      ],
      windows: [
        // Window on the West wall (x=0), 2m from the top corner
        { wall: "west", position: 2, width: 1.2 } 
      ]
    },
    {
      id: "kitchen",
      name: "Kitchen",
      x: 5,
      y: 0,
      width: 3,
      height: 4,
      doors: [
        // Door to living room on the West wall (x=5)
        { wall: "west", position: 1.5, width: 0.8 }
      ],
      windows: [
        { wall: "east", position: 1.5, width: 1.0 }
      ]
    },
    {
      id: "master_bedroom",
      name: "Master Bedroom",
      x: 0,
      y: 4,
      width: 4,
      height: 4.5,
      doors: [
        { wall: "north", position: 2, width: 0.9 }
      ],
      windows: [
        { wall: "south", position: 1.5, width: 1.5 }
      ]
    },
    {
      id: "bedroom_2",
      name: "Bedroom 2",
      x: 4,
      y: 4,
      width: 4,
      height: 4.5,
      doors: [
        { wall: "north", position: 1, width: 0.8 }
      ],
      windows: [
        { wall: "south", position: 2, width: 1.2 }
      ]
    }
  ]
};