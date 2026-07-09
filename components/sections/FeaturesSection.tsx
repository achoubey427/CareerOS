'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

const features = [
  {
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
    title: 'Skill Intelligence',
    desc: 'AI automatically maps, rates, and tracks 500+ skills across your entire professional history.',
    color: '#22d3ee',
    gradient: 'from-cyan-500/20 to-transparent',
  },
  {
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
    title: 'Career Velocity',
    desc: 'Track how fast you\'re advancing compared to peers and accelerate with AI-recommended actions.',
    color: '#fbbf24',
    gradient: 'from-amber-500/20 to-transparent',
  },
  {
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" />
      </svg>
    ),
    title: 'Network Graph',
    desc: 'Visualize your professional connections as a dynamic network. Discover warm introductions automatically.',
    color: '#34d399',
    gradient: 'from-emerald-500/20 to-transparent',
  },
  {
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
    title: 'Market Intelligence',
    desc: 'Real-time salary benchmarks, demand forecasts, and company culture insights across 10,000+ employers.',
    color: '#a78bfa',
    gradient: 'from-violet-500/20 to-transparent',
  },
  {
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
    title: 'Application Autopilot',
    desc: 'AI generates tailored cover letters, optimizes your resume, and manages application tracking end-to-end.',
    color: '#f472b6',
    gradient: 'from-pink-500/20 to-transparent',
  },
  {
    icon: (
      <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
    title: 'Learning Paths',
    desc: 'Curated courses, projects, and certifications mapped exactly to your next career milestone.',
    color: '#fb923c',
    gradient: 'from-orange-500/20 to-transparent',
  },
];

export default function FeaturesSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="relative py-32 overflow-hidden bg-space">
      <div className="absolute inset-0 cyber-grid-animated opacity-30" />

      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-6 border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-white/60" />
            <span className="text-xs text-slate-300 font-medium uppercase tracking-wider">Full Feature Suite</span>
          </div>
          <h2 className="section-title font-display text-white mb-4">
            Everything Your Career{' '}
            <span className="text-gradient-cyan">Demands</span>
          </h2>
          <p className="text-slate-400 text-lg max-w-xl mx-auto">
            A complete operating system built for ambitious professionals.
            No spreadsheets. No guesswork. Pure intelligence.
          </p>
        </motion.div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.8, delay: 0.08 * i, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -8, scale: 1.01 }}
              className="relative glass-card rounded-2xl p-6 overflow-hidden group cursor-pointer hologram-panel"
            >
              {/* Tech HUD corners */}
              <div className="hud-corner hud-corner-tl opacity-30 group-hover:opacity-100 transition-opacity duration-300" style={{ borderColor: feat.color + '80' }} />
              <div className="hud-corner hud-corner-tr opacity-30 group-hover:opacity-100 transition-opacity duration-300" style={{ borderColor: feat.color + '80' }} />
              <div className="hud-corner hud-corner-bl opacity-30 group-hover:opacity-100 transition-opacity duration-300" style={{ borderColor: feat.color + '80' }} />
              <div className="hud-corner hud-corner-br opacity-30 group-hover:opacity-100 transition-opacity duration-300" style={{ borderColor: feat.color + '80' }} />

              {/* Background gradient on hover */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${feat.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl`}
              />

              {/* Border glow on hover */}
              <div
                className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{ boxShadow: `inset 0 0 0 1px ${feat.color}40` }}
              />

              <div className="relative z-10">
                {/* Icon */}
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center mb-5 transition-transform duration-300 group-hover:scale-110"
                  style={{ backgroundColor: feat.color + '15', color: feat.color }}
                >
                  {feat.icon}
                </div>

                <h3 className="font-display font-bold text-white text-lg mb-3">{feat.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{feat.desc}</p>

                {/* Learn more */}
                <div
                  className="mt-5 flex items-center gap-1.5 text-xs font-medium opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0"
                  style={{ color: feat.color }}
                >
                  <span>Learn more</span>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
