'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import dynamic from 'next/dynamic';

const CareerCoreSphere = dynamic(() => import('@/components/three/CareerCoreSphere'), { ssr: false });

const skills = [
  'Data Science', 'Machine Learning', 'UX Design', 'Strategy',
  'Leadership', 'AI/ML', 'React', 'TypeScript', 'AWS', 'Product',
];

export default function CareerCoreSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="relative py-32 overflow-hidden bg-space">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_30%_50%,rgba(6,182,212,0.06),transparent)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_40%_at_70%_50%,rgba(139,92,246,0.06),transparent)]" />

      <div className="max-w-7xl mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* 3D Sphere */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={inView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 1, ease: 'easeOut' }}
            className="relative h-[320px] sm:h-[420px] lg:h-[600px]"
          >
            <CareerCoreSphere />

            {/* Center label */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <motion.div
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="text-center"
              >
                <div className="text-2xl font-display font-bold text-white opacity-20">Career Core</div>
              </motion.div>
            </div>

            {/* Floating skill labels — only shown on larger screens */}
            <div className="hidden lg:block">
            {skills.slice(0, 6).map((skill, i) => {
              const angle = (i / 6) * Math.PI * 2;
              const r = 200;
              const x = Math.cos(angle) * r + 250;
              const y = Math.sin(angle) * r + 300;
              return (
                <motion.div
                  key={skill}
                  initial={{ opacity: 0 }}
                  animate={inView ? { opacity: 1 } : {}}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className="absolute text-xs font-medium text-slate-400 glass rounded-full px-3 py-1 pointer-events-none"
                  style={{ left: x, top: y, transform: 'translate(-50%,-50%)' }}
                >
                  {skill}
                </motion.div>
              );
            })}
            </div>
          </motion.div>

          {/* Content */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
          >
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-6 border border-cyan-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
              <span className="text-xs text-cyan-300 font-medium uppercase tracking-wider">Your Career Universe</span>
            </div>

            <h2 className="section-title font-display text-white mb-6">
              Your Skills,{' '}
              <span className="text-gradient-cyan">Mapped as a</span>
              <br />
              Living Universe
            </h2>

            <p className="text-slate-400 text-lg leading-relaxed mb-8">
              Career OS visualizes every skill, experience, and connection you have
              as a dynamic universe — constantly expanding, always illuminating
              your strongest paths forward.
            </p>

            <div className="space-y-4 mb-10">
              {[
                { icon: '🌐', title: 'Skill Graph AI', desc: 'Automatically maps 500+ skills and their interdependencies' },
                { icon: '⚡', title: 'Real-time Updates', desc: 'Your career universe grows as you learn and achieve' },
                { icon: '🎯', title: 'Gap Analysis', desc: 'Pinpoints exact skills needed for your next role' },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 20 }}
                  animate={inView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: 0.4 + i * 0.1 }}
                  className="flex items-start gap-4 glass-card rounded-xl p-4"
                >
                  <span className="text-2xl">{item.icon}</span>
                  <div>
                    <div className="font-semibold text-white mb-1">{item.title}</div>
                    <div className="text-sm text-slate-400">{item.desc}</div>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.button
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              className="btn-primary px-8 py-3.5 rounded-xl font-semibold"
            >
              Get Started
            </motion.button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
