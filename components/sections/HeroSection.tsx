'use client';

import { useEffect, useRef } from 'react';
import { motion, useInView, useAnimation } from 'framer-motion';
import dynamic from 'next/dynamic';
import Link from 'next/link';

const ParticleField = dynamic(() => import('@/components/three/ParticleField'), { ssr: false });

const statsData = [
  { value: '94%', label: 'Placement Rate' },
  { value: '3.2x', label: 'Faster Promotions' },
  { value: '50K+', label: 'Professionals' },
];

export default function HeroSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.12, delayChildren: 0.3 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] } },
  };

  return (
    <section
      ref={ref}
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-space"
      aria-label="Hero section"
    >
      {/* Deep space background */}
      <div className="absolute inset-0 bg-gradient-radial from-cyan-950/20 via-space to-space" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(6,182,212,0.12),transparent)]" />
      <div className="absolute inset-0 cyber-grid-animated opacity-40" />

      {/* 3D Particle Background */}
      <ParticleField />

      {/* Ambient glow orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl animate-pulse-glow" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-violet-500/5 rounded-full blur-3xl animate-pulse-glow" style={{ animationDelay: '1.5s' }} />

      {/* Floating Telemetry Widget - Left (Desktop only) */}
      <motion.div 
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1, duration: 0.8 }}
        className="absolute left-10 top-1/3 hidden xl:block w-48 font-mono text-[9px] text-slate-500 border border-cyan-500/10 p-3 rounded-lg glass-card hologram-panel select-none"
      >
        <div className="hud-corner hud-corner-tl" />
        <div className="hud-corner hud-corner-br" />
        <div className="text-cyan-400 font-bold mb-1">[ TELEMETRY_CORE ]</div>
        <div className="space-y-1">
          <div>SYS_NODE: NEBULA-9</div>
          <div>LATITUDE: 35.689 N</div>
          <div>LONGITUDE: 139.692 E</div>
          <div>ALTITUDE: 104M</div>
          <div className="text-cyan-500 animate-pulse">STATUS: COMM_OK</div>
        </div>
      </motion.div>

      {/* Floating Diagnostics Widget - Right (Desktop only) */}
      <motion.div 
        initial={{ opacity: 0, x: 30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.2, duration: 0.8 }}
        className="absolute right-10 top-1/3 hidden xl:block w-48 font-mono text-[9px] text-slate-500 border border-violet-500/10 p-3 rounded-lg glass-card hologram-panel select-none"
      >
        <div className="hud-corner hud-corner-tr" />
        <div className="hud-corner hud-corner-bl" />
        <div className="text-violet-400 font-bold mb-1">[ COGNITIVE_DIAG ]</div>
        <div className="space-y-1">
          <div>NEURAL_LOAD: 23%</div>
          <div>THROUGHPUT: 980T/S</div>
          <div>ALIGN_CONF: 94.6%</div>
          <div>BUFFER: CLEAR</div>
          <div className="text-violet-400 animate-pulse">TARGET_LOCK: Nebula</div>
        </div>
      </motion.div>

      {/* Main content */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate={inView ? 'visible' : 'hidden'}
        className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-16 text-center"
      >
        {/* Badge */}
        <motion.div variants={itemVariants} className="inline-flex items-center gap-2 glass rounded-full px-5 py-2 mb-5 border border-cyan-500/20">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          <span className="text-sm text-cyan-300 font-medium tracking-wide">AI-Powered Career Intelligence</span>
        </motion.div>

        {/* Headline */}
        <motion.h1
          variants={itemVariants}
          className="font-display font-bold text-4xl md:text-5xl lg:text-6xl leading-[1.08] mb-6 tracking-tight"
        >
          <span className="text-gradient-hero">Your Career,</span>
          <br />
          <span className="text-white">Optimized by AI.</span>
          <br />
          <span
            className="bg-gradient-to-r from-cyan-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent animate-gradient"
            style={{ backgroundSize: '200% 200%' }}
          >
            Navigated in Real-Time.
          </span>
        </motion.h1>

        {/* Subheadline */}
        <motion.p
          variants={itemVariants}
          className="text-base md:text-lg text-slate-400 max-w-xl mx-auto mb-10 leading-relaxed"
        >
          Career OS is the operating system for your professional future.
          Map your skills, discover opportunities, and let AI navigate every
          step of your career journey.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-4 justify-center mb-14">
          <Link href="/signup" passHref legacyBehavior>
            <motion.a
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.97 }}
              className="btn-primary px-10 py-4 rounded-xl text-base font-semibold relative overflow-hidden group text-center no-min block"
            >
              <span className="relative z-10 text-white">Launch Career OS</span>
              <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-300" />
            </motion.a>
          </Link>
          <Link href="/signup" passHref legacyBehavior>
            <motion.a
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.97 }}
              className="btn-secondary px-10 py-4 rounded-xl text-base font-semibold flex items-center justify-center gap-2 text-center no-min block text-slate-300"
            >
              <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Watch Demo</span>
            </motion.a>
          </Link>
        </motion.div>

        {/* Stats Bar */}
        <motion.div
          variants={itemVariants}
          className="flex flex-wrap justify-center gap-10 mb-20"
        >
          {statsData.map((stat, i) => (
            <div key={i} className="text-center">
              <div className="font-display font-bold text-3xl md:text-4xl text-gradient-cyan mb-1.5">{stat.value}</div>
              <div className="text-sm text-slate-500 tracking-wide font-medium">{stat.label}</div>
            </div>
          ))}
        </motion.div>

        {/* Divider line before dashboard */}
        <motion.div
          variants={itemVariants}
          className="flex items-center gap-4 mb-12 max-w-md mx-auto"
        >
          <div className="flex-1 h-px bg-gradient-to-r from-transparent to-cyan-500/30" />
          <span className="font-mono text-[10px] text-cyan-500/60 tracking-widest uppercase">System Preview</span>
          <div className="flex-1 h-px bg-gradient-to-l from-transparent to-cyan-500/30" />
        </motion.div>

        {/* Dashboard Preview */}
        <motion.div
          variants={itemVariants}
          className="relative max-w-5xl mx-auto"
        >
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 6, ease: 'easeInOut', repeat: Infinity }}
            className="relative glass-card rounded-2xl overflow-hidden hologram-panel hologram-flicker border border-cyan-500/20"
            style={{
              boxShadow: '0 40px 100px rgba(0,0,0,0.85), 0 0 0 1px rgba(6,182,212,0.2), 0 0 80px rgba(6,182,212,0.12)',
            }}
          >
            {/* Hologram Effects */}
            <div className="hud-corner hud-corner-tl" />
            <div className="hud-corner hud-corner-tr" />
            <div className="hud-corner hud-corner-bl" />
            <div className="hud-corner hud-corner-br" />
            <div className="scanline-bar" />

            {/* Window chrome */}
            <div className="flex items-center gap-2 px-5 py-3.5 border-b border-white/10 bg-white/[0.03] font-mono text-[9px] text-slate-500">
              <div className="w-3 h-3 rounded-full bg-cyan-500/70" />
              <div className="w-3 h-3 rounded-full bg-violet-500/70" />
              <div className="w-3 h-3 rounded-full bg-amber-500/70" />
              <div className="flex-1 mx-4 h-6 bg-white/5 rounded-md flex items-center px-3 border border-white/5">
                <span className="text-xs text-cyan-500/70">careeros://system-core/alex-telemetry</span>
              </div>
              <span className="tracking-widest hidden sm:inline text-cyan-400 animate-pulse">[ COGNITIVE_BRIDGE: SYNCED ]</span>
            </div>

            {/* Telemetry info bar */}
            <div className="flex items-center justify-between px-6 py-2 border-b border-white/5 bg-slate-950/40 font-mono text-[9px] text-slate-500">
              <span>DEVICE: COGNITIVE_NODE_09</span>
              <span>GRID_COORD: 47.16.88.92</span>
              <span>EST_BANDWIDTH: 1.2 GB/S</span>
              <span className="text-cyan-400">LATENCY: 8ms</span>
            </div>

            {/* Dashboard mockup content */}
            <div className="p-4 md:p-6 grid grid-cols-1 md:grid-cols-3 gap-4 relative">
              {/* Left Panel */}
              <div className="space-y-3">
                <div className="glass rounded-xl p-4 relative overflow-hidden border border-white/5">
                  <div className="hud-corner hud-corner-tl !top-2 !left-2 !w-1 !h-1" />
                  <div className="hud-corner hud-corner-br !bottom-2 !right-2 !w-1 !h-1" />
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 mb-2">
                    <span>GITHUB_METRICS:</span>
                    <span className="text-cyan-400">SYNC_OK</span>
                  </div>
                  <div className="text-2xl font-bold text-cyan-400 font-display tracking-tight glow-text-cyan">1,248</div>
                  <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">commits YTD</div>
                  <div className="mt-3 grid grid-cols-8 gap-0.5 opacity-80">
                    {Array.from({ length: 32 }).map((_, j) => (
                      <div
                        key={j}
                        className="h-2 rounded-sm transition-colors duration-500 hover:bg-cyan-300"
                        style={{ backgroundColor: Math.random() > 0.35 ? `rgba(6,182,212,${Math.random() * 0.8 + 0.2})` : 'rgba(255,255,255,0.04)' }}
                      />
                    ))}
                  </div>
                </div>
                <div className="glass rounded-xl p-4 relative overflow-hidden border border-white/5">
                  <div className="hud-corner hud-corner-tr !top-2 !right-2 !w-1 !h-1" />
                  <div className="hud-corner hud-corner-bl !bottom-2 !left-2 !w-1 !h-1" />
                  <div className="text-[10px] font-mono text-slate-500 mb-3 uppercase tracking-wider">Skill_Vitals</div>
                  {['React', 'TypeScript', 'Python', 'AWS'].map((skill, j) => (
                    <div key={j} className="flex items-center gap-2 mb-2 font-mono">
                      <div className="text-[10px] text-slate-400 w-20 truncate">{skill}</div>
                      <div className="flex-1 h-1 bg-white/10 rounded-full overflow-hidden p-[0.5px]">
                        <div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-500" style={{ width: `${[91, 97, 99, 90][j]}%` }} />
                      </div>
                      <div className="text-[10px] text-cyan-400 w-8 text-right">{[91, 97, 99, 90][j]}%</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Center - Readiness Sphere */}
              <div className="flex flex-col items-center justify-center glass rounded-xl p-4 relative overflow-hidden border border-white/5">
                <div className="hud-corner hud-corner-tl !top-2 !left-2 !w-1 !h-1" />
                <div className="hud-corner hud-corner-tr !top-2 !right-2 !w-1 !h-1" />
                <div className="hud-corner hud-corner-bl !bottom-2 !left-2 !w-1 !h-1" />
                <div className="hud-corner hud-corner-br !bottom-2 !right-2 !w-1 !h-1" />
                <div className="text-[10px] font-mono text-slate-500 mb-3 uppercase tracking-wider">Readiness_Index</div>
                <div className="relative w-28 h-28 mb-3">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="6" />
                    <circle
                      cx="50" cy="50" r="40" fill="none"
                      stroke="url(#progressGrad)" strokeWidth="6"
                      strokeDasharray={`${0.94 * 251.2} ${251.2}`}
                      strokeLinecap="round"
                      className="drop-shadow-[0_0_8px_rgba(6,182,212,0.4)]"
                    />
                    <defs>
                      <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#06b6d4" />
                        <stop offset="100%" stopColor="#8b5cf6" />
                      </linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-bold text-3xl text-white tracking-tight glow-text-cyan">94%</span>
                    <span className="text-[9px] font-mono text-cyan-400 tracking-widest uppercase mt-0.5">READY</span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 w-full text-center font-mono">
                  {[['Skills', '89%'], ['Network', '92%'], ['Experience', '96%'], ['Role Fit', '90%']].map(([label, val]) => (
                    <div key={label} className="glass rounded-lg p-2 border border-white/5">
                      <div className="text-[9px] text-slate-500 uppercase">{label}</div>
                      <div className="text-xs font-semibold text-cyan-400 mt-0.5">{val}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Panel */}
              <div className="space-y-3">
                <div className="glass rounded-xl p-4 relative overflow-hidden border border-white/5">
                  <div className="hud-corner hud-corner-tr !top-2 !right-2 !w-1 !h-1" />
                  <div className="hud-corner hud-corner-bl !bottom-2 !left-2 !w-1 !h-1" />
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-5 h-5 rounded bg-gradient-to-br from-cyan-400 to-violet-500 flex items-center justify-center text-[10px] font-bold text-white">N</div>
                    <span className="text-[10px] font-mono text-slate-300 font-medium">NAVIGATOR_FEED</span>
                    <div className="ml-auto w-1.5 h-1.5 bg-cyan-400 rounded-full animate-pulse" />
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed font-mono">
                    &ldquo;Explore the Senior PM role at Nebula Dynamics. Your skills align perfectly. Launch preparation?&rdquo;
                  </p>
                </div>
                <div className="glass rounded-xl p-4 relative overflow-hidden border border-white/5">
                  <div className="text-[10px] font-mono text-slate-500 mb-2 uppercase tracking-wider">Growth_Velocity</div>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-[10px] text-slate-400 truncate">Senior PM</span>
                    <div className="flex-1 h-0.5 bg-gradient-to-r from-cyan-500 to-amber-500" />
                    <span className="text-[10px] text-amber-400 font-semibold">Director</span>
                  </div>
                </div>
                <div className="glass rounded-xl p-4 relative overflow-hidden border border-white/5">
                  <div className="text-[10px] font-mono text-slate-500 mb-2 uppercase tracking-wider">Vector_Path</div>
                  <div className="space-y-1">
                    {[100, 65, 30].map((w, j) => (
                      <div key={j} className="h-1 bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-cyan-500/60" style={{ width: `${w}%` }} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Glow reflection */}
          <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-3/4 h-20 bg-cyan-500/10 blur-3xl rounded-full" />
        </motion.div>
      </motion.div>

      {/* Scroll indicator */}
      <motion.div
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 z-10"
      >
        <div className="text-xs text-slate-600">Scroll to explore</div>
        <div className="w-5 h-8 rounded-full border border-slate-700 flex items-start justify-center pt-1.5">
          <div className="w-1 h-2 rounded-full bg-cyan-500 animate-bounce" />
        </div>
      </motion.div>
    </section>
  );
}
