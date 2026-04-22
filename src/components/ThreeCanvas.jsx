import React, { useRef, useEffect, useState, useMemo } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { 
  OrbitControls, 
  PointerLockControls, 
  Plane, 
  Box,
  Environment,
  Sky,
  Text
} from '@react-three/drei'
import * as THREE from 'three'
import { getMaterialPreset } from '../utils/materialPresets'

// Utility: Generate exterior walls from room layout
function generateExteriorWalls(rooms, wallThickness = 0.2) {
  if (!rooms || rooms.length === 0) return []

  // Collect all room boundaries
  const boundaries = []
  rooms.forEach(room => {
    if (room.enabled) {
      // Each room contributes its edges to the boundary
      boundaries.push({
        x1: room.x,
        z1: room.y,
        x2: room.x + room.width,
        z2: room.y,
        type: 'horizontal' // North wall
      })
      boundaries.push({
        x1: room.x,
        z1: room.y + room.height,
        x2: room.x + room.width,
        z2: room.y + room.height,
        type: 'horizontal' // South wall
      })
      boundaries.push({
        x1: room.x,
        z1: room.y,
        x2: room.x,
        z2: room.y + room.height,
        type: 'vertical' // West wall
      })
      boundaries.push({
        x1: room.x + room.width,
        z1: room.y,
        x2: room.x + room.width,
        z2: room.y + room.height,
        type: 'vertical' // East wall
      })
    }
  })

  // Filter to only keep exterior edges (not shared between rooms)
  const exteriorEdges = []
  boundaries.forEach((edge, i) => {
    let isExterior = true
    boundaries.forEach((other, j) => {
      if (i !== j) {
        // Check if edges are identical (opposite direction = shared internal wall)
        if (
          (edge.x1 === other.x1 && edge.z1 === other.z1 && 
           edge.x2 === other.x2 && edge.z2 === other.z2) ||
          (edge.x1 === other.x2 && edge.z1 === other.z2 && 
           edge.x2 === other.x1 && edge.z2 === other.z1)
        ) {
          isExterior = false
        }
      }
    })
    if (isExterior) {
      exteriorEdges.push(edge)
    }
  })

  // Convert edges to wall definitions
  const walls = exteriorEdges.map(edge => ({
    x1: edge.x1,
    z1: edge.z1,
    x2: edge.x2,
    z2: edge.z2,
    type: edge.type
  }))

  return walls
}

// Utility: Check collision with walls
function checkCollision(position, walls, collisionRadius = 0.4) {
  for (let wall of walls) {
    const { x1, z1, x2, z2 } = wall
    
    if (wall.type === 'horizontal') {
      // Horizontal wall (constant z)
      const minX = Math.min(x1, x2)
      const maxX = Math.max(x1, x2)
      if (position.x > minX - collisionRadius && 
          position.x < maxX + collisionRadius &&
          Math.abs(position.z - z1) < collisionRadius) {
        return true
      }
    } else {
      // Vertical wall (constant x)
      const minZ = Math.min(z1, z2)
      const maxZ = Math.max(z1, z2)
      if (position.z > minZ - collisionRadius && 
          position.z < maxZ + collisionRadius &&
          Math.abs(position.x - x1) < collisionRadius) {
        return true
      }
    }
  }
  return false
}

// First-person movement component with collision detection
function FirstPersonController({ layout, walls }) {
  const { camera, gl } = useThree()
  const controlsRef = useRef()
  const keysPressed = useRef({})
  const moveSpeed = 0.1
  
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.getObject().position.set(2, 1.6, 2)
    }
  }, [layout])
  
  useEffect(() => {
    const handleKeyDown = (e) => {
      keysPressed.current[e.key.toLowerCase()] = true
    }
    
    const handleKeyUp = (e) => {
      keysPressed.current[e.key.toLowerCase()] = false
    }
    
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])
  
  useFrame(() => {
    if (!controlsRef.current) return
    
    const controller = controlsRef.current.getObject()
    const forward = new THREE.Vector3(0, 0, -1)
    const right = new THREE.Vector3(1, 0, 0)
    
    forward.applyQuaternion(controller.quaternion)
    right.applyQuaternion(controller.quaternion)
    
    forward.y = 0
    right.y = 0
    forward.normalize()
    right.normalize()
    
    // Try to move and check collision
    const newPos = controller.position.clone()
    
    if (keysPressed.current['w']) newPos.addScaledVector(forward, moveSpeed)
    if (keysPressed.current['s']) newPos.addScaledVector(forward, -moveSpeed)
    if (keysPressed.current['a']) newPos.addScaledVector(right, -moveSpeed)
    if (keysPressed.current['d']) newPos.addScaledVector(right, moveSpeed)
    
    // Only move if no collision
    if (!checkCollision(newPos, walls)) {
      controller.position.copy(newPos)
    }
  })
  
  return (
    <PointerLockControls ref={controlsRef} selector="#canvas-container" />
  )
}

// Room walls generator - now with exterior walls only and room labels
function RoomWalls({ layout }) {
  if (!layout || !layout.rooms) return null
  
  const wallHeight = 2.8
  const wallThickness = 0.2
  
  // Get material preset
  const material = getMaterialPreset(layout.material || 'paint')
  const wallColor = material.wallColor
  const floorColor = material.floorColor
  
  // Memoize walls to prevent recalculation
  const walls = useMemo(() => generateExteriorWalls(layout.rooms, wallThickness), [layout.rooms])
  
  // Calculate room centers for label placement
  const roomCenters = useMemo(() => {
    return layout.rooms
      .filter(room => room.enabled)
      .map(room => ({
        id: room.id,
        name: room.name,
        x: room.x + room.width / 2,
        z: room.y + room.height / 2,
        width: room.width,
        height: room.height
      }))
  }, [layout.rooms])
  
  return (
    <group>
      {/* Floor */}
      <Plane 
        args={[layout.width || 12, layout.height || 10]} 
        rotation={[-Math.PI / 2, 0, 0]} 
        position={[0, -0.05, 0]}
        receiveShadow
        frustumCulled
      >
        <meshStandardMaterial 
          color={floorColor} 
          roughness={material.roughness} 
          metalness={material.metalness} 
        />
      </Plane>
      
      {/* Generate exterior walls */}
      {walls.map((wall, idx) => {
        const { x1, z1, x2, z2, type } = wall
        
        if (type === 'horizontal') {
          const length = Math.abs(x2 - x1)
          const centerX = (x1 + x2) / 2
          return (
            <Box 
              key={`wall-${idx}`}
              args={[length, wallHeight, wallThickness]}
              position={[centerX, wallHeight/2, z1]}
              castShadow
              receiveShadow
              frustumCulled
            >
              <meshStandardMaterial 
                color={wallColor} 
                roughness={material.roughness} 
                metalness={material.metalness} 
              />
            </Box>
          )
        } else {
          const length = Math.abs(z2 - z1)
          const centerZ = (z1 + z2) / 2
          return (
            <Box 
              key={`wall-${idx}`}
              args={[wallThickness, wallHeight, length]}
              position={[x1, wallHeight/2, centerZ]}
              castShadow
              receiveShadow
              frustumCulled
            >
              <meshStandardMaterial 
                color={wallColor} 
                roughness={material.roughness} 
                metalness={material.metalness} 
              />
            </Box>
          )
        }
      })}
      
      {/* Ceiling */}
      <Plane 
        args={[layout.width || 12, layout.height || 10]} 
        rotation={[-Math.PI / 2, 0, 0]} 
        position={[0, wallHeight, 0]}
        receiveShadow
        frustumCulled
      >
        <meshStandardMaterial color="#ffffff" roughness={0.9} metalness={0.1} transparent opacity={0.3} />
      </Plane>
      
      {/* Room labels and dimensions */}
      {roomCenters.map((room) => (
        <React.Fragment key={`room-info-${room.id}`}>
          <Text
            position={[room.x, 1.7, room.z]}
            fontSize={0.4}
            color="#333333"
            anchorX="center"
            anchorY="middle"
            frustumCulled={false}
            maxWidth={Math.min(room.width, room.height) * 0.8}
          >
            {room.name}
          </Text>
          <Text
            position={[room.x, 1.3, room.z]}
            fontSize={0.25}
            color="#666666"
            anchorX="center"
            anchorY="middle"
            frustumCulled={false}
          >
            {(room.width * layout.scale).toFixed(2)}m × {(room.height * layout.scale).toFixed(2)}m
          </Text>
        </React.Fragment>
      ))}
    </group>
  )
}

// Simple furniture placeholders with optimization
function Furniture({ layout }) {
  if (!layout || !layout.furniture) return null
  
  return (
    <group>
      {layout.furniture.map((item, idx) => (
        <Box 
          key={idx}
          args={[item.width, item.height, item.depth]}
          position={[item.x, item.y, item.z]}
          castShadow
          receiveShadow
          frustumCulled
        >
          <meshStandardMaterial color={item.color || '#8B4513'} roughness={0.3} metalness={0.2} />
        </Box>
      ))}
    </group>
  )
}

// Main Canvas Component
function ThreeCanvas({ layout }) {
  const [isReady, setIsReady] = useState(false)
  
  // Memoize walls for collision detection
  const walls = useMemo(() => {
    return generateExteriorWalls(layout?.rooms || [], 0.2)
  }, [layout?.rooms])
  
  if (!layout) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: '#1a1a2e',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white'
      }}>
        <div style={{ textAlign: 'center' }}>
          <h2>🏠 Instant Walkthrough</h2>
          <p>Select room configuration and click Generate</p>
        </div>
      </div>
    )
  }
  
  return (
    <div id="canvas-container" style={{ width: '100%', height: '100%' }}>
      <Canvas
        shadows
        dpr={[1, 1.5]} // Limit pixel ratio for performance
        camera={{ position: [3, 1.6, 3], fov: 75 }}
        onCreated={() => setIsReady(true)}
        style={{ background: '#87CEEB' }}
      >
        {/* Optimized Lighting */}
        <ambientLight intensity={0.7} />
        
        {/* Main directional light with optimized shadow map */}
        <directionalLight 
          position={[5, 10, 7]} 
          intensity={0.9} 
          castShadow 
          shadow-camera-left={-15}
          shadow-camera-right={15}
          shadow-camera-top={15}
          shadow-camera-bottom={-15}
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
        />
        
        {/* Fill light from opposite side */}
        <pointLight position={[-5, 5, -5]} intensity={0.4} />
        
        {/* Slight overhead light */}
        <pointLight position={[0, 5, 0]} intensity={0.3} />
        
        {/* Environment */}
        <Sky distance={450000} sunPosition={[5, 10, 7]} inclination={0} azimuth={0.25} />
        <Environment preset="city" intensity={0.5} />
        
        {/* Helper grid (optional, helps with orientation) */}
        <primitive object={new THREE.GridHelper(20, 20, '#888888', '#444444')} position={[0, -0.1, 0]} />
        
        {/* Room and walls */}
        <RoomWalls layout={layout} />
        
        {/* Furniture */}
        <Furniture layout={layout} />
        
        {/* First person controls with collision detection */}
        <FirstPersonController layout={layout} walls={walls} />
      </Canvas>
    </div>
  )
}

export default ThreeCanvas
