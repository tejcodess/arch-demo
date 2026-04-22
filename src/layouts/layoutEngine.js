import { LAYOUT_2BHK } from './templates';

// Function to scale the layout based on target area in square meters
export function generateLayout(bhkType = "2BHK", targetAreaSqM = 75) {
  let baseTemplate;

  // Select the right template based on BHK type
  if (bhkType === "2BHK") {
    baseTemplate = LAYOUT_2BHK;
  } else {
    baseTemplate = LAYOUT_2BHK; // Default fallback for now
  }

  // Calculate scaling factor
  // Area scales by the square of the length. So Length = sqrt(Target / Base)
  const scaleFactor = Math.sqrt(targetAreaSqM / baseTemplate.totalArea);

  // Create a new scaled layout
  const scaledLayout = {
    ...baseTemplate,
    totalArea: targetAreaSqM,
    rooms: baseTemplate.rooms.map(room => {
      return {
        ...room,
        // Scale coordinates and dimensions
        x: room.x * scaleFactor,
        y: room.y * scaleFactor,
        width: room.width * scaleFactor,
        height: room.height * scaleFactor,
        // Scale door and window positions and widths
        doors: room.doors.map(door => ({
          ...door,
          position: door.position * scaleFactor,
          width: door.width * scaleFactor
        })),
        windows: room.windows.map(win => ({
          ...win,
          position: win.position * scaleFactor,
          width: win.width * scaleFactor
        }))
      };
    })
  };

  return scaledLayout;
}
