'use client';

import { useRef, useState, useEffect } from 'react';
import { motion, useInView, AnimatePresence } from 'framer-motion';

const messages = [
  { role: 'ai', text: 'Good morning, Alex! Your placement readiness jumped to 94%. The Senior PM role at Nebula Dynamics is a 97% match. Ready to launch your application?', delay: 0 },
  { role: 'user', text: 'What skills do I still need to close the gap?', delay: 2 },
  { role: 'ai', text: 'You\'re strong on 8/10 requirements. Two focus areas: Kubernetes certification (3-week path available) and stakeholder presentation skills. I\'ve queued a tailored study plan.', delay: 4 },
  { role: 'user', text: 'Schedule interview prep for next week.', delay: 6 },
  { role: 'ai', text: 'Done. I\'ve blocked Monday–Wednesday evenings and prepared 40 behavioural questions based on Nebula\'s interview patterns. Your success probability: 89%.', delay: 8 },
];

const insights = [
  { label: 'Roles Matched', value: '127', change: '+14', color: '#22d3ee' },
  { label: 'Skill Score', value: '94%', change: '+3%', color: '#a78bfa' },
  { label: 'Interview Ready', value: '89%', change: '+12%', color: '#34d399' },
];

export default function AINavigatorSection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });
  const [visibleMessages, setVisibleMessages] = useState<number[]>([]);

  useEffect(() => {
    if (!inView) return;
    messages.forEach((msg, i) => {
      setTimeout(() => {
        setVisibleMessages((prev) => [...prev, i]);
      }, msg.delay * 500 + 400);
    });
  }, [inView]);

  return (
    <section ref={ref} className="relative py-32 overflow-hidden bg-space" aria-label="AI Navigator section">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_60%_at_70%_50%,rgba(6,182,212,0.06),transparent)]" />

      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Content */}
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            <div className="inline-flex items-center gap-2 glass rounded-full px-4 py-1.5 mb-6 border border-cyan-500/20">
              <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-xs text-cyan-300 font-medium uppercase tracking-wider">AI Navigator — Nexus</span>
            </div>

            <h2 className="section-title font-display text-white mb-6">
              Your AI Career{' '}
              <span className="text-gradient-cyan">Navigator</span>
              <br />
              Never Sleeps
            </h2>

            <p className="text-slate-400 text-lg leading-relaxed mb-10">
              Nexus, your AI co-pilot, works 24/7 analyzing market trends,
              monitoring your growth, and delivering hyper-personalized
              guidance that keeps your career always ahead.
            </p>

            <div className="grid grid-cols-3 gap-3 mb-10">
              {insights.map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={inView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className="glass-card rounded-xl p-4 text-center"
                >
                  <div className="font-display font-bold text-2xl mb-1" style={{ color: item.color }}>
                    {item.value}
                  </div>
                  <div className="text-xs text-slate-400 mb-1">{item.label}</div>
                  <div className="text-xs text-green-400">{item.change}</div>
                </motion.div>
              ))}
            </div>

            <div className="space-y-3">
              {[
                '🎯 Personalized role recommendations updated daily',
                '📊 Real-time market intelligence & salary insights',
                '🚀 Auto-generates cover letters & interview prep',
                '🔔 Alerts when your dream company is hiring',
              ].map((feat, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={inView ? { opacity: 1, x: 0 } : {}}
                  transition={{ delay: 0.5 + i * 0.08 }}
                  className="flex items-center gap-3 text-slate-300 text-sm"
                >
                  <span>{feat}</span>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* AI Chat Interface */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={inView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative"
          >
            <div
              className="glass-card rounded-2xl overflow-hidden hologram-panel hologram-flicker border border-cyan-500/25"
              style={{ boxShadow: '0 40px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(6,182,212,0.2), 0 0 60px rgba(6,182,212,0.1)' }}
            >
              {/* Holographic overlays */}
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-tr" />
              <div className="hud-corner hud-corner-bl" />
              <div className="hud-corner hud-corner-br" />
              <div className="scanline-bar" />
              {/* Header */}
              <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10 bg-white/[0.03]">
                <div className="relative">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center font-bold text-white text-sm">N</div>
                  <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-400 border-2 border-space" />
                </div>
                <div>
                  <div className="font-semibold text-white text-sm">Nexus AI</div>
                  <div className="text-xs text-green-400">Online • Processing your career data</div>
                </div>
                <div className="ml-auto flex gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>

              {/* Messages */}
              <div
                className="p-5 space-y-4 min-h-[320px] max-h-[320px] md:min-h-[380px] md:max-h-[380px] overflow-y-auto"
                role="log"
                aria-label="Nexus AI conversation"
                aria-live="polite"
                aria-atomic="false"
              >
                <AnimatePresence>
                  {messages.map((msg, i) =>
                    visibleMessages.includes(i) ? (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4 }}
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        {msg.role === 'ai' && (
                          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center text-xs font-bold text-white mr-2 flex-shrink-0 mt-0.5">N</div>
                        )}
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            msg.role === 'ai'
                              ? 'glass border border-cyan-500/20 text-slate-200'
                              : 'bg-gradient-to-br from-cyan-600 to-violet-600 text-white'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </motion.div>
                    ) : null
                  )}
                </AnimatePresence>
              </div>

              {/* Input */}
              <div className="px-5 py-4 border-t border-white/10 bg-white/[0.02]">
                <div className="flex items-center gap-3 glass rounded-xl px-4 py-3 border border-white/10">
                  <input
                    type="text"
                    placeholder="Ask Nexus anything about your career..."
                    className="flex-1 bg-transparent text-sm text-slate-300 placeholder-slate-600 outline-none min-h-0"
                    aria-label="Message to Nexus AI"
                  />
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center no-min"
                    aria-label="Send message"
                  >
                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </motion.button>
                </div>
              </div>
            </div>

            {/* Glow */}
            <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-2/3 h-12 bg-cyan-500/15 blur-2xl rounded-full" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
