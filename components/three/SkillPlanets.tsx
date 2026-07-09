'use client';

import { useRef, Suspense, useState, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial, Html, Ring } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';

export interface Skill {
  id: string;
  name: string;
  level: number;
  category: 'framework' | 'language' | 'database' | 'cloud' | 'tool' | 'soft_skill' | 'leadership';
  skill_source: 'resume_analysis' | 'job_match' | 'manual' | 'tailored_resume';
  confidence_score: number | null;
  is_recommended: boolean;
  job_match_id: string | null;
}

interface PlanetData {
  id: string;
  name: string;
  color: string;
  emissive: string;
  size: number;
  orbitRadius: number;
  orbitSpeed: number;
  orbitTiltX: number;
  orbitTiltZ: number;
  angleOffset: number;
  distort: number;
  description: string;
  level: number;
  is_recommended: boolean;
  skill_source: string;
  confidence_score: number | null;
}

// Category Configuration mapping
const CATEGORY_CONFIG: Record<
  string,
  { color: string; emissive: string; radius: number; speed: number; tiltX: number; tiltZ: number }
> = {
  framework:  { color: '#22d3ee', emissive: '#0891b2', radius: 2.4, speed: 0.35, tiltX: Math.PI / 8,   tiltZ: Math.PI / 16 },
  language:   { color: '#60a5fa', emissive: '#3b82f6', radius: 3.4, speed: 0.28, tiltX: Math.PI / 6,   tiltZ: -Math.PI / 12 },
  database:   { color: '#34d399', emissive: '#10b981', radius: 4.5, speed: 0.22, tiltX: -Math.PI / 10, tiltZ: Math.PI / 10 },
  cloud:      { color: '#a78bfa', emissive: '#8b5cf6', radius: 5.6, speed: 0.17, tiltX: Math.PI / 4,   tiltZ: Math.PI / 8 },
  tool:       { color: '#f472b6', emissive: '#ec4899', radius: 6.8, speed: 0.13, tiltX: Math.PI / 5,   tiltZ: -Math.PI / 6 },
  soft_skill: { color: '#fbbf24', emissive: '#f59e0b', radius: 8.0, speed: 0.10, tiltX: -Math.PI / 6,  tiltZ: Math.PI / 4 },
  leadership: { color: '#fb923c', emissive: '#f97316', radius: 9.2, speed: 0.07, tiltX: Math.PI / 7,   tiltZ: Math.PI / 12 },
};

function SkillPlanet({ planet, onClick }: { planet: PlanetData; onClick: () => void }) {
  const ref = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [angle, setAngle] = useState(planet.angleOffset);

  useFrame((state, delta) => {
    // Orbit motion (slow down if hovered)
    const speedMultiplier = hovered ? 0.15 : 1.0;
    const nextAngle = angle + delta * planet.orbitSpeed * speedMultiplier;
    setAngle(nextAngle);

    if (groupRef.current) {
      groupRef.current.position.x = Math.cos(nextAngle) * planet.orbitRadius;
      groupRef.current.position.z = Math.sin(nextAngle) * planet.orbitRadius;
      // Organic biological wave offset
      groupRef.current.position.y = Math.sin(nextAngle * 1.5) * 0.2;
    }

    if (ref.current) {
      // Rotation on its own axis
      ref.current.rotation.y += delta * 0.5;
      const scale = hovered ? 1.4 : 1.0;
      ref.current.scale.lerp(new THREE.Vector3(scale, scale, scale), 0.15);
    }
  });

  const labelClasses = hovered
    ? planet.is_recommended
      ? 'bg-slate-950/95 text-white border-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.5)] scale-110'
      : 'bg-slate-950/95 text-white border-cyan-500 shadow-[0_0_12px_rgba(6,182,212,0.5)] scale-110'
    : 'bg-slate-950/70 text-slate-400 border-white/10';

  const dotColor = planet.is_recommended ? '#f59e0b' : planet.color;

  return (
    <group rotation={[planet.orbitTiltX, 0, planet.orbitTiltZ]}>
      <group ref={groupRef}>
        <mesh
          ref={ref}
          onClick={onClick}
          onPointerOver={() => { setHovered(true); document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { setHovered(false); document.body.style.cursor = 'default'; }}
        >
          <sphereGeometry args={[planet.size, 32, 32]} />
          <MeshDistortMaterial
            color={planet.color}
            emissive={planet.emissive}
            emissiveIntensity={hovered ? 2.0 : planet.is_recommended ? 0.3 : 0.6}
            distort={planet.distort}
            speed={planet.is_recommended ? 1.0 : 2.0}
            roughness={planet.is_recommended ? 0.6 : 0.1}
            metalness={planet.is_recommended ? 0.2 : 0.9}
            transparent={planet.is_recommended}
            opacity={planet.is_recommended ? (hovered ? 0.8 : 0.35) : 1.0}
          />
        </mesh>

        {/* Outer Glow Halo */}
        <Sphere args={[planet.size * 1.35, 16, 16]}>
          <meshBasicMaterial
            color={planet.color}
            transparent
            opacity={hovered ? 0.3 : planet.is_recommended ? 0.05 : 0.08}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </Sphere>

        {hovered && <pointLight color={planet.color} intensity={2.0} distance={3} />}

        {/* Floating HTML label */}
        <Html distanceFactor={10} position={[0, planet.size + 0.3, 0]}>
          <div className={`transition-all duration-300 pointer-events-none select-none px-2 py-0.5 rounded border text-[10px] font-mono tracking-wider flex items-center gap-1.5 ${labelClasses}`}>
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: dotColor, boxShadow: `0 0 6px ${dotColor}` }} />
            {planet.is_recommended ? `[GAP] ${planet.name}` : planet.name}
          </div>
        </Html>
      </group>

      {/* Orbit Trail */}
      {!planet.is_recommended && Array.from({ length: 3 }).map((_, idx) => {
        const trailAngle = angle - (idx + 1) * 0.06;
        const tx = Math.cos(trailAngle) * planet.orbitRadius;
        const tz = Math.sin(trailAngle) * planet.orbitRadius;
        const ty = Math.sin(trailAngle * 1.5) * 0.2;
        const size = planet.size * (1 - (idx + 1) * 0.22);
        const opacity = 0.35 * (1 - (idx + 1) * 0.3);
        
        return (
          <mesh key={idx} position={[tx, ty, tz]}>
            <sphereGeometry args={[size, 16, 16]} />
            <meshBasicMaterial color={planet.color} transparent opacity={opacity} depthWrite={false} />
          </mesh>
        );
      })}

      {/* Tilted orbit path ring */}
      <Ring args={[planet.orbitRadius - 0.01, planet.orbitRadius + 0.01, 128]}>
        <meshBasicMaterial
          color={planet.color}
          transparent
          opacity={planet.is_recommended ? 0.03 : 0.07}
          side={THREE.DoubleSide}
        />
      </Ring>
    </group>
  );
}

function CentralCore() {
  const meshRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.12;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      <Sphere ref={meshRef} args={[0.8, 32, 32]}>
        <MeshDistortMaterial
          color="#ffffff"
          emissive="#22d3ee"
          emissiveIntensity={1.2}
          distort={0.25}
          speed={1.5}
        />
      </Sphere>
      <pointLight color="#22d3ee" intensity={3.0} distance={12} />
    </group>
  );
}

interface SkillPlanetsProps {
  skills?: Skill[];
}

const MOCK_FALLBACK_SKILLS: Skill[] = [
  { id: 'mock-1', name: 'React', level: 92, category: 'framework', skill_source: 'manual', confidence_score: 95, is_recommended: false, job_match_id: null },
  { id: 'mock-2', name: 'TypeScript', level: 85, category: 'language', skill_source: 'manual', confidence_score: 90, is_recommended: false, job_match_id: null },
  { id: 'mock-3', name: 'Machine Learning', level: 74, category: 'cloud', skill_source: 'manual', confidence_score: 80, is_recommended: false, job_match_id: null },
  { id: 'mock-4', name: 'Data Science', level: 81, category: 'cloud', skill_source: 'manual', confidence_score: 85, is_recommended: false, job_match_id: null },
  { id: 'mock-5', name: 'UX Design', level: 68, category: 'tool', skill_source: 'manual', confidence_score: 75, is_recommended: false, job_match_id: null },
  { id: 'mock-6', name: 'Strategy', level: 79, category: 'soft_skill', skill_source: 'manual', confidence_score: 80, is_recommended: false, job_match_id: null },
  { id: 'mock-7', name: 'Leadership', level: 88, category: 'leadership', skill_source: 'manual', confidence_score: 90, is_recommended: false, job_match_id: null },
  { id: 'mock-8', name: 'Network', level: 83, category: 'soft_skill', skill_source: 'manual', confidence_score: 85, is_recommended: false, job_match_id: null },
];

export default function SkillPlanets({ skills = MOCK_FALLBACK_SKILLS }: SkillPlanetsProps) {
  const [selected, setSelected] = useState<PlanetData | null>(null);

  // Group skills by category to calculate non-overlapping offsets
  const processedPlanets = useMemo(() => {
    const categoryGroups: Record<string, Skill[]> = {};
    for (const skill of skills) {
      if (!categoryGroups[skill.category]) {
        categoryGroups[skill.category] = [];
      }
      categoryGroups[skill.category].push(skill);
    }

    const planetsList: PlanetData[] = [];

    for (const category of Object.keys(CATEGORY_CONFIG)) {
      const config = CATEGORY_CONFIG[category];
      const categorySkills = categoryGroups[category] || [];
      const total = categorySkills.length;

      categorySkills.forEach((skill, idx) => {
        const angleOffset = total > 0 ? (idx / total) * Math.PI * 2 : 0;
        
        // Active vs Recommended sizing
        const size = skill.is_recommended 
          ? 0.35 
          : 0.42 + (skill.level / 100) * 0.22;

        const distort = skill.is_recommended ? 0.1 : 0.18 + (skill.level / 100) * 0.15;

        // Custom descriptions based on metadata
        let description = `MAPPED SKILL - Level ${skill.level}% proficiency`;
        if (skill.is_recommended) {
          description = `RECOMMENDED GAP - Required keyword identified in target job match.`;
        } else if (skill.skill_source === 'tailored_resume') {
          description = `TAILORED SKILL - Integrated into a tailored resume draft.`;
        }

        planetsList.push({
          id: skill.id,
          name: skill.name,
          color: config.color,
          emissive: config.emissive,
          size,
          orbitRadius: config.radius,
          orbitSpeed: config.speed,
          orbitTiltX: config.tiltX,
          orbitTiltZ: config.tiltZ,
          angleOffset,
          distort,
          description,
          level: skill.level,
          is_recommended: skill.is_recommended,
          skill_source: skill.skill_source,
          confidence_score: skill.confidence_score,
        });
      });
    }

    return planetsList;
  }, [skills]);

  return (
    <div className="relative w-full h-full">
      <Canvas camera={{ position: [0, 9, 13], fov: 48 }} gl={{ antialias: true, alpha: true }}>
        <ambientLight intensity={0.3} />
        <pointLight position={[10, 10, 10]} intensity={1.5} color="#06b6d4" />
        <pointLight position={[-10, -10, 5]} intensity={1.0} color="#8b5cf6" />
        <Suspense fallback={null}>
          <CentralCore />
          {processedPlanets.map((planet) => (
            <SkillPlanet
              key={planet.id}
              planet={planet}
              onClick={() => setSelected(planet)}
            />
          ))}
        </Suspense>
      </Canvas>

      {/* Selected Planet HUD Panel */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, x: 20 }}
            animate={{ opacity: 1, scale: 1, x: 0 }}
            exit={{ opacity: 0, scale: 0.85, x: 10 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="absolute top-4 right-4 sm:top-8 sm:right-8 glass-card rounded-2xl p-5 min-w-[250px] max-w-[280px] border hologram-panel hologram-flicker z-20"
            style={{ borderColor: selected.color + '60' }}
          >
            <div className="hud-corner hud-corner-tl" />
            <div className="hud-corner hud-corner-tr" />
            <div className="hud-corner hud-corner-bl" />
            <div className="hud-corner hud-corner-br" />
            <div className="scanline-bar" />

            <button
              onClick={() => setSelected(null)}
              className="absolute top-3 right-3 text-slate-400 hover:text-white font-mono text-sm leading-none transition-colors"
            >
              [X]
            </button>
            
            <div className="flex items-center gap-3 mb-4">
              <div className="w-3.5 h-3.5 rounded-full animate-pulse" style={{ backgroundColor: selected.is_recommended ? '#f59e0b' : selected.color, boxShadow: `0 0 12px ${selected.is_recommended ? '#f59e0b' : selected.color}` }} />
              <span className="font-display font-bold text-white text-base tracking-wide uppercase truncate">{selected.name}</span>
            </div>
            
            <div className="font-mono text-[9px] text-slate-500 mb-1">STATION_ROLE_STATUS:</div>
            <div className="text-xs text-slate-300 mb-4 tracking-wide font-medium leading-relaxed">{selected.description}</div>
            
            <div className="flex justify-between items-center font-mono text-[9px] text-slate-500 mb-1">
              <span>METRIC_LEVEL:</span>
              <span style={{ color: selected.is_recommended ? '#f59e0b' : selected.color }}>{selected.level}%</span>
            </div>
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden border border-white/5 p-[1px] mb-4">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${selected.level}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className="h-full rounded-full"
                style={{ background: selected.is_recommended ? '#f59e0b' : `linear-gradient(90deg, ${selected.color}, ${selected.emissive})` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 p-2 rounded-xl border border-white/5 bg-white/[0.01] text-[10px] font-mono mb-2">
              <div>
                <span className="text-slate-500 block uppercase tracking-wider text-[8px]">SOURCE</span>
                <span className="text-white font-semibold">{selected.skill_source.replace('_', ' ')}</span>
              </div>
              <div>
                <span className="text-slate-500 block uppercase tracking-wider text-[8px]">CONFIDENCE</span>
                <span className="text-cyan-400 font-semibold">{selected.confidence_score ? `${selected.confidence_score}%` : 'N/A'}</span>
              </div>
            </div>
            
            <div className="mt-3 pt-3 border-t border-white/5 flex justify-between items-center font-mono text-[9px] text-slate-600">
              <span>SYSTEM: OK</span>
              <span>LOCK: TRUE</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
