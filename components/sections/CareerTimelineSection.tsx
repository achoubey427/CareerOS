'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

const timelineEvents = [
  {
    year: '2019',
    role: 'Junior Developer',
    company: 'Startup Hub',
    color: '#22d3ee',
    skills: ['React', 'JavaScript'],
    achievement: 'Built first production app',
    completed: true,
  },
  {
    year: '2021',
    role: 'Mid-Level Engineer',
    company: 'TechVision Inc.',
    color: '#a78bfa',
    skills: ['TypeScript', 'Node.js', 'AWS'],
    achievement: 'Led team of 4 engineers',
    completed: true,
  },
  {
    year: '2023',
    role: 'Senior PM',
    company: 'DataFlow AI',
    color: '#fbbf24',
    skills: ['Strategy', 'ML Ops', 'Leadership'],
    achievement: 'Launched flagship AI product',
    completed: true,
  },
  {
    year: '2025',
    role: 'Director of Product',
    company: 'Nebula Dynamics',
    color: '#34d399',
    skills: ['Executive', 'P&L', 'Vision'],
    achievement: 'AI-projected: 89% match',
    completed: false,
    active: true,
  },
  {
    year: '2027',
    role: 'VP of Product',
    company: 'Future Co.',
    color: '#f472b6',
    skills: ['C-Suite', 'M&A', 'IPO'],
    achievement: 'AI roadmap: high confidence',
    completed: false,
  },
];

export default function CareerTimelineSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="relative py-32 overflow-hidden bg-space">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_50%_70%_at_50%_50%,rgba(251,191,36,0.04),transparent)]" />

      <div className="max-w-5xl mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-20"
        >
          <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-6 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span className="text-xs text-amber-300 font-medium uppercase tracking-wider">Career Timeline</span>
          </div>
          <h2 className="section-title font-display text-white mb-4">
            Your Career{' '}
            <span className="bg-gradient-to-r from-amber-400 to-cyan-400 bg-clip-text text-transparent">
              Growth Track
            </span>
          </h2>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            AI plots your past achievements and projects your future milestones
            with confidence-weighted predictions.
          </p>
        </motion.div>

        {/* Timeline */}
        <div className="relative" role="list" aria-label="Career timeline">
          {/* Center line — hidden on mobile, shown on lg */}
          <div className="hidden lg:block absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-0.5">
            <motion.div
              initial={{ scaleY: 0, originY: 0 }}
              animate={inView ? { scaleY: 1 } : {}}
              transition={{ duration: 1.5, ease: 'easeOut', delay: 0.3 }}
              className="h-full bg-gradient-to-b from-cyan-500/80 via-violet-500/60 to-pink-500/40"
            />
          </div>

          <div className="space-y-8 lg:space-y-12">
            {timelineEvents.map((event, i) => {
              const isLeft = i % 2 === 0;
              return (
                <motion.div
                  key={i}
                  role="listitem"
                  aria-current={event.active ? 'step' : undefined}
                  initial={{ opacity: 0, x: isLeft ? -50 : 50 }}
                  animate={inView ? { opacity: 1, x: 0 } : {}}
                  transition={{ duration: 0.6, delay: 0.2 + i * 0.15 }}
                  className={`relative flex items-center
                    /* Mobile: always left-aligned single column */
                    flex-col lg:${isLeft ? 'flex-row' : 'flex-row-reverse'}
                  `}
                >
                  {/* Card */}
                  <div className={`w-full lg:w-[calc(50%-2rem)] ${isLeft ? 'lg:pr-8' : 'lg:pl-8'} pl-10 lg:pl-0`}>
                    <motion.div
                      whileHover={{ scale: 1.02, y: -4 }}
                      className="glass-card rounded-2xl p-5 relative overflow-hidden hologram-panel"
                      style={{
                        borderColor: event.color + '40',
                        boxShadow: event.active
                          ? `0 0 30px ${event.color}25, 0 0 0 1px ${event.color}40`
                          : undefined,
                      }}
                    >
                      {/* Tech HUD corners */}
                      <div className="hud-corner hud-corner-tl" style={{ borderColor: event.color + '80' }} />
                      <div className="hud-corner hud-corner-tr" style={{ borderColor: event.color + '80' }} />
                      <div className="hud-corner hud-corner-bl" style={{ borderColor: event.color + '80' }} />
                      <div className="hud-corner hud-corner-br" style={{ borderColor: event.color + '80' }} />

                      {/* Active glow */}
                      {event.active && (
                        <div
                          className="absolute inset-0 opacity-5 rounded-2xl"
                          style={{ background: `radial-gradient(circle at center, ${event.color}, transparent)` }}
                        />
                      )}

                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs font-medium uppercase tracking-widest" style={{ color: event.color }}>
                          {event.year}
                        </span>
                        {event.active && (
                          <span className="text-xs glass px-2 py-0.5 rounded-full border animate-pulse" style={{ borderColor: event.color + '50', color: event.color }}>
                            AI Projected
                          </span>
                        )}
                        {!event.completed && !event.active && (
                          <span className="text-xs text-slate-600">Future</span>
                        )}
                      </div>

                      <h3 className="font-display font-bold text-white text-lg mb-1">{event.role}</h3>
                      <div className="text-sm text-slate-400 mb-3">{event.company}</div>
                      <div className="text-xs text-slate-500 mb-3 italic">{event.achievement}</div>

                      <div className="flex flex-wrap gap-1.5">
                        {event.skills.map((skill) => (
                          <span
                            key={skill}
                            className="text-xs px-2 py-0.5 rounded-full bg-white/5 border"
                            style={{ borderColor: event.color + '30', color: event.color + 'cc' }}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </motion.div>
                  </div>

                  {/* Center node — on mobile positioned to the left */}
                  <div className="absolute left-0 lg:left-1/2 top-6 lg:top-auto lg:-translate-x-1/2 z-10">
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={inView ? { scale: 1 } : {}}
                      transition={{ delay: 0.4 + i * 0.15, type: 'spring', stiffness: 300 }}
                      className="w-5 h-5 rounded-full border-2 flex items-center justify-center"
                      style={{
                        borderColor: event.color,
                        backgroundColor: event.completed ? event.color : 'rgba(2,8,23,0.9)',
                        boxShadow: `0 0 ${event.active ? '20px' : '10px'} ${event.color}60`,
                      }}
                    >
                      {event.completed && (
                        <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                      {event.active && (
                        <div className="w-2 h-2 rounded-full animate-ping" style={{ backgroundColor: event.color }} aria-hidden="true" />
                      )}
                    </motion.div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
