export const twoBHKTemplates = [
  {
    name: "Standard 2BHK",
    width: 12,
    height: 10,
    rooms: [
      {
        type: 'living',
        x: 0,
        y: 0,
        width: 6,
        height: 5,
        enabled: true
      },
      {
        type: 'kitchen',
        x: 6,
        y: 0,
        width: 4,
        height: 4,
        enabled: true
      },
      {
        type: 'bedroom',
        x: 0,
        y: 5,
        width: 4,
        height: 5,
        enabled: true
      },
      {
        type: 'bedroom',
        x: 4,
        y: 5,
        width: 4,
        height: 5,
        enabled: true
      },
      {
        type: 'bathroom',
        x: 8,
        y: 4,
        width: 2,
        height: 2,
        enabled: true
      },
      {
        type: 'balcony',
        x: 10,
        y: 0,
        width: 2,
        height: 3,
        enabled: false
      }
    ]
  },
  {
    name: "2BHK with Master Bedroom",
    width: 11,
    height: 11,
    rooms: [
      {
        type: 'living',
        x: 0,
        y: 0,
        width: 6,
        height: 6,
        enabled: true
      },
      {
        type: 'kitchen',
        x: 6,
        y: 0,
        width: 5,
        height: 4,
        enabled: true
      },
      {
        type: 'bedroom',
        x: 0,
        y: 6,
        width: 5,
        height: 5,
        enabled: true
      },
      {
        type: 'bedroom',
        x: 5,
        y: 6,
        width: 3,
        height: 5,
        enabled: true
      },
      {
        type: 'bathroom',
        x: 8,
        y: 6,
        width: 2,
        height: 2,
        enabled: true
      },
      {
        type: 'balcony',
        x: 3,
        y: 6,
        width: 2,
        height: 2,
        enabled: false
      }
    ]
  }
]
