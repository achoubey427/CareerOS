'use client';

import { useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial, Ring, Text } from '@react-three/drei';
import * as THREE from 'three';

function CoreSphere() {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.3;
      meshRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.1;
    }
  });
  return (
    <Sphere ref={meshRef} args={[2.2, 64, 64]}>
      <MeshDistortMaterial
        color="#0891b2"
        attach="material"
        distort={0.35}
        speed={2.5}
        roughness={0}
        metalness={0.8}
        emissive="#06b6d4"
        emissiveIntensity={0.3}
      />
    </Sphere>
  );
}

function OrbitRing({ radius, color, speed, tilt }: { radius: number; color: string; speed: number; tilt: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.z = state.clock.elapsedTime * speed;
    }
  });
  return (
    <Ring ref={ref} args={[radius - 0.01, radius + 0.01, 128]} rotation={[tilt, 0, 0]}>
      <meshBasicMaterial color={color} transparent opacity={0.5} side={THREE.DoubleSide} />
    </Ring>
  );
}

interface SkillOrbProps {
  angle: number;
  radius: number;
  color: string;
  speed: number;
}

function SkillOrb({ angle, radius, color, speed }: SkillOrbProps) {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) {
      const t = state.clock.elapsedTime * speed + angle;
      ref.current.position.x = Math.cos(t) * radius;
      ref.current.position.z = Math.sin(t) * radius;
      ref.current.position.y = Math.sin(t * 0.7) * 0.5;
    }
  });
  return (
    <group ref={ref}>
      <Sphere args={[0.25, 32, 32]}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.6}
          roughness={0.1}
          metalness={0.9}
        />
      </Sphere>
      <pointLight color={color} intensity={1.5} distance={3} />
    </group>
  );
}

const skillOrbs = [
  { angle: 0,    radius: 3.8, color: '#22d3ee', speed: 0.5  },
  { angle: 1.2,  radius: 3.8, color: '#a78bfa', speed: 0.5  },
  { angle: 2.4,  radius: 3.8, color: '#fbbf24', speed: 0.5  },
  { angle: 3.6,  radius: 3.8, color: '#34d399', speed: 0.5  },
  { angle: 4.8,  radius: 3.8, color: '#f472b6', speed: 0.5  },
  { angle: 0.6,  radius: 5.5, color: '#60a5fa', speed: 0.3  },
  { angle: 2.1,  radius: 5.5, color: '#c084fc', speed: 0.3  },
  { angle: 3.7,  radius: 5.5, color: '#4ade80', speed: 0.3  },
];

export default function CareerCoreSphere() {
  return (
    <Canvas camera={{ position: [0, 2, 12], fov: 50 }} gl={{ antialias: true, alpha: true }}>
      <ambientLight intensity={0.2} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#06b6d4" />
      <pointLight position={[-10, -10, -10]} intensity={0.8} color="#8b5cf6" />
      <Suspense fallback={null}>
        <CoreSphere />
        <OrbitRing radius={3.8} color="#22d3ee" speed={0.4} tilt={Math.PI / 6} />
        <OrbitRing radius={5.5} color="#8b5cf6" speed={-0.3} tilt={Math.PI / 3} />
        <OrbitRing radius={7.0} color="#fbbf24" speed={0.2} tilt={Math.PI / 5} />
        {skillOrbs.map((orb, i) => (
          <SkillOrb key={i} {...orb} />
        ))}
      </Suspense>
    </Canvas>
  );
}
