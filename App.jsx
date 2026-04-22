import { generateLayout } from './src/layouts/layoutEngine';

function App() {
  // Let's simulate a user requesting a 2BHK that is 100 square meters
  const dynamicLayout = generateLayout("2BHK", 100);
  
  console.log("Scaled Layout:", dynamicLayout);

  return (
    <div style={{ padding: '20px' }}>
      <h1>Instant Walkthrough</h1>
      <p>Check the console for the SCALED layout data!</p>
      <p>Base area was 75sqm. Requested was 100sqm.</p>
    </div>
  )
}

export default App; 