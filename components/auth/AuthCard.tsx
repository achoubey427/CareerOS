'use client';

import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface AuthCardProps {
  children: ReactNode;
  title: string;
  subtitle: string;
  badge?: string;
}

/**
 * AuthCard — glassmorphism container matching CareerOS design system.
 * Features: HUD corners, scanline, ambient glow, holographic border.
 */
export function AuthCard({ children, title, subtitle, badge }: AuthCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-md"
    >
      {/* Ambient glow behind the card */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-cyan-500/8 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] bg-violet-500/8 rounded-full blur-2xl" />
      </div>

      {/* Main card */}
      <div
        className="relative rounded-2xl overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.02) 100%)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 40px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(6,182,212,0.15), inset 0 1px 0 rgba(255,255,255,0.08)',
        }}
      >
        {/* HUD corner decorations */}
        <div className="hud-corner hud-corner-tl" />
        <div className="hud-corner hud-corner-tr" />
        <div className="hud-corner hud-corner-bl" />
        <div className="hud-corner hud-corner-br" />

        {/* Scanline animation */}
        <div className="scanline-bar" />

        {/* Top gradient accent line */}
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/60 to-transparent" />

        {/* Card content */}
        <div className="px-8 pt-10 pb-8">
          {/* Badge */}
          {badge && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 mb-6"
            >
              <div
                className="flex items-center gap-2 rounded-full px-4 py-1.5 border border-cyan-500/20"
                style={{ background: 'rgba(6,182,212,0.08)', backdropFilter: 'blur(8px)' }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-xs text-cyan-300 font-medium tracking-wide">{badge}</span>
              </div>
            </motion.div>
          )}

          {/* Title */}
          <motion.h1
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.5 }}
            className="font-display font-bold text-3xl text-white mb-2 tracking-tight"
          >
            {title}
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
            className="text-slate-400 text-sm leading-relaxed mb-8"
          >
            {subtitle}
          </motion.p>

          {/* Slot for form content */}
          {children}
        </div>

        {/* Bottom gradient */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-500/30 to-transparent" />
      </div>

      {/* Bottom font mono status bar */}
      <div className="flex items-center justify-center gap-3 mt-4 font-mono text-[9px] text-slate-600 tracking-widest">
        <span className="w-1 h-1 rounded-full bg-green-500" />
        <span>CAREEROS_AUTH_SYSTEM</span>
        <span className="text-slate-700">|</span>
        <span className="text-cyan-600">CONN: SECURE</span>
        <span className="text-slate-700">|</span>
        <span>TLS: 1.3</span>
      </div>
    </motion.div>
  );
}
