'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import dynamic from 'next/dynamic';

const SkillPlanets = dynamic(() => import('@/components/three/SkillPlanets'), { ssr: false });

const planetList = [
  { name: 'React', color: '#22d3ee', level: 92 },
  { name: 'ML / AI', color: '#a78bfa', level: 74 },
  { name: 'Leadership', color: '#fb923c', level: 88 },
  { name: 'UX Design', color: '#f472b6', level: 68 },
  { name: 'TypeScript', color: '#60a5fa', level: 85 },
  { name: 'Data Science', color: '#34d399', level: 81 },
  { name: 'Strategy', color: '#fbbf24', level: 79 },
  { name: 'Network', color: '#c084fc', level: 83 },
];

export default function SkillGalaxySection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} id="features" className="relative py-32 overflow-hidden bg-space">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_50%,rgba(139,92,246,0.05),transparent)]" />

      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-6 border border-violet-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
            <span className="text-xs text-violet-300 font-medium uppercase tracking-wider">Skill Galaxy</span>
          </div>
          <h2 className="section-title font-display text-white mb-4">
            Explore Your{' '}
            <span className="text-gradient-violet">Skill Universe</span>
          </h2>
          <p className="text-slate-400 text-lg max-w-2xl mx-auto">
            Each planet is a skill domain. Size reflects proficiency.
            Click to explore, discover gaps, and chart your growth path.
          </p>
        </motion.div>

        {/* 3D Canvas */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={inView ? { opacity: 1, scale: 1 } : {}}
          transition={{ duration: 1, delay: 0.2 }}
          className="relative h-[380px] sm:h-[480px] lg:h-[550px] glass-card rounded-3xl overflow-hidden mb-12"
          style={{ boxShadow: '0 40px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(139,92,246,0.1)' }}
        >
          <SkillPlanets />

          {/* Overlay hint */}
          <div className="absolute top-5 left-5 glass rounded-xl px-4 py-2 border border-violet-500/20">
            <div className="text-xs text-violet-300 font-medium">🪐 Skill Galaxy</div>
            <div className="text-xs text-slate-500">8 skill domains active</div>
          </div>
        </motion.div>

        {/* Skill Legend */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {planetList.map((p, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: 0.3 + i * 0.06 }}
              className="glass-card rounded-xl p-4"
            >
              <div className="flex items-center gap-2 mb-3">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: p.color, boxShadow: `0 0 8px ${p.color}80` }}
                />
                <span className="text-sm font-semibold text-white">{p.name}</span>
              </div>
              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={inView ? { width: `${p.level}%` } : {}}
                  transition={{ duration: 1, delay: 0.5 + i * 0.05, ease: 'easeOut' }}
                  className="h-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${p.color}99, ${p.color})` }}
                />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-xs text-slate-500">Proficiency</span>
                <span className="text-xs font-medium" style={{ color: p.color }}>{p.level}%</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
