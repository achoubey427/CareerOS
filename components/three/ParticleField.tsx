'use client';

import { useRef, useMemo, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Points, PointMaterial, Sphere, MeshDistortMaterial, Ring } from '@react-three/drei';
import * as THREE from 'three';

// Starfield particles in the background
function StarField({ count = 2000 }: { count?: number }) {
  const ref = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 80;
      positions[i3 + 1] = (Math.random() - 0.5) * 80;
      positions[i3 + 2] = (Math.random() - 0.5) * 80;
    }
    return positions;
  }, [count]);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.x = state.clock.elapsedTime * 0.003;
      ref.current.rotation.y = state.clock.elapsedTime * 0.005;
    }
  });

  return (
    <Points ref={ref} positions={positions} stride={3} frustumCulled={false}>
      <PointMaterial
        transparent
        color="#22d3ee"
        size={0.06}
        sizeAttenuation={true}
        depthWrite={false}
        opacity={0.4}
      />
    </Points>
  );
}

// Glowing Core Sphere in the center of the Hero background
function CoreSphere() {
  const outerRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (outerRef.current) {
      outerRef.current.rotation.y = t * 0.15;
      // Pulsing scale for animated energy feeling
      const scale = 1 + Math.sin(t * 1.8) * 0.04;
      outerRef.current.scale.set(scale, scale, scale);
    }
    if (innerRef.current) {
      innerRef.current.rotation.y = -t * 0.3;
      innerRef.current.rotation.x = t * 0.1;
    }
  });

  return (
    <group position={[0, -0.5, 0]}>
      {/* Outer energy glow shell */}
      <Sphere ref={outerRef} args={[1.92, 32, 32]}>
        <MeshDistortMaterial
          color="#06b6d4"
          attach="material"
          distort={0.12}
          speed={2.0}
          roughness={0.05}
          metalness={0.9}
          emissive="#22d3ee"
          emissiveIntensity={1.0}
          transparent
          opacity={0.38}
        />
      </Sphere>
      {/* Inner tech lattice core */}
      <Sphere ref={innerRef} args={[1.52, 16, 16]}>
        <meshBasicMaterial
          color="#8b5cf6"
          wireframe
          transparent
          opacity={0.32}
        />
      </Sphere>
      <pointLight color="#22d3ee" intensity={2.5} distance={8} />
    </group>
  );
}

// Orbital tech rings surrounding the Core
function OrbitRing({ radius, color, speed, tiltX, tiltZ }: { radius: number; color: string; speed: number; tiltX: number; tiltZ: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.z = state.clock.elapsedTime * speed;
    }
  });
  return (
    <Ring ref={ref} args={[radius - 0.012, radius + 0.012, 128]} rotation={[tiltX, 0, tiltZ]} position={[0, -0.5, 0]}>
      <meshBasicMaterial color={color} transparent opacity={0.14} side={THREE.DoubleSide} />
    </Ring>
  );
}

// Small skill data nodes revolving in the orbits
function OrbitingNode({ radius, angleOffset, color, speed, verticalWave }: { radius: number; angleOffset: number; color: string; speed: number; verticalWave: boolean }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) {
      const t = state.clock.elapsedTime * speed + angleOffset;
      ref.current.position.x = Math.cos(t) * radius;
      ref.current.position.z = Math.sin(t) * radius;
      if (verticalWave) {
        ref.current.position.y = 1 + Math.sin(t * 1.5) * 0.8;
      } else {
        ref.current.position.y = 1;
      }
    }
  });
  return (
    <group ref={ref}>
      <Sphere args={[0.16, 16, 16]}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} />
      </Sphere>
      <pointLight color={color} intensity={0.8} distance={3} />
    </group>
  );
}

// Interactive Camera Parallax based on cursor movement
function CameraController() {
  const { camera, mouse } = useThree();
  useFrame(() => {
    // Smoothly interpolate camera position according to mouse position
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, mouse.x * 4, 0.05);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, mouse.y * 3 + 2, 0.05);
    camera.lookAt(0, 1, 0);
  });
  return null;
}

export default function ParticleField() {
  return (
    <div className="absolute inset-0 z-0">
      <Canvas
        camera={{ position: [0, 2, 15], fov: 60 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.3} />
        <pointLight position={[10, 10, 10]} intensity={1.5} color="#06b6d4" />
        <pointLight position={[-10, -10, -10]} intensity={0.8} color="#8b5cf6" />
        
        <Suspense fallback={null}>
          <StarField count={2500} />
          <CoreSphere />
          
          {/* Concentric orbit rings */}
          <OrbitRing radius={4.2} color="#06b6d4" speed={0.2} tiltX={Math.PI / 5} tiltZ={Math.PI / 12} />
          <OrbitRing radius={5.8} color="#8b5cf6" speed={-0.15} tiltX={Math.PI / 3} tiltZ={-Math.PI / 8} />
          <OrbitRing radius={7.5} color="#f59e0b" speed={0.1} tiltX={Math.PI / 4} tiltZ={Math.PI / 6} />
          
          {/* Orbiting skill node indicators */}
          <OrbitingNode radius={4.2} angleOffset={0} color="#22d3ee" speed={0.25} verticalWave={false} />
          <OrbitingNode radius={4.2} angleOffset={Math.PI} color="#38bdf8" speed={0.25} verticalWave={false} />
          <OrbitingNode radius={5.8} angleOffset={Math.PI / 3} color="#a78bfa" speed={-0.2} verticalWave={true} />
          <OrbitingNode radius={5.8} angleOffset={Math.PI * 1.3} color="#c084fc" speed={-0.2} verticalWave={true} />
          <OrbitingNode radius={7.5} angleOffset={Math.PI / 6} color="#fbbf24" speed={0.15} verticalWave={false} />
          
          <CameraController />
        </Suspense>
      </Canvas>
    </div>
  );
}
