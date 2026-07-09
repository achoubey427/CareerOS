'use client';

import { useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import Link from 'next/link';

export default function CTASection() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section ref={ref} className="relative py-32 overflow-hidden bg-space">
      {/* Animated gradient background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-900/30 via-space to-violet-900/20" />
        <motion.div
          animate={{
            background: [
              'radial-gradient(ellipse 80% 60% at 30% 50%, rgba(6,182,212,0.15), transparent)',
              'radial-gradient(ellipse 80% 60% at 70% 50%, rgba(139,92,246,0.15), transparent)',
              'radial-gradient(ellipse 80% 60% at 30% 50%, rgba(6,182,212,0.15), transparent)',
            ],
          }}
          transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-0"
        />
        <div className="absolute inset-0 grid-lines opacity-30" />
      </div>

      {/* Floating orbs */}
      <div className="absolute top-10 left-10 w-80 h-80 bg-cyan-500/8 rounded-full blur-3xl animate-float" />
      <div className="absolute bottom-10 right-10 w-96 h-96 bg-violet-500/8 rounded-full blur-3xl animate-float-slow" style={{ animationDelay: '2s' }} />

      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 glass rounded-full px-5 py-2 mb-8 border border-cyan-500/30">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-sm text-cyan-300 font-medium">Start Your Journey Today</span>
          </div>

          {/* Headline */}
          <h2 className="font-display font-bold text-3xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.05] mb-6 tracking-tight">
            <span className="text-white">The Operating System</span>
            <br />
            <span className="text-gradient-hero">for Your Professional</span>
            <br />
            <span className="text-white">Future</span>
          </h2>

          <p className="text-xl text-slate-400 mb-12 max-w-2xl mx-auto leading-relaxed">
            Don&apos;t let your career happen by accident. Join 50,000+ professionals
            who navigate their future with precision, powered by AI.
          </p>

          {/* Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-14">
            <Link href="/signup" passHref legacyBehavior>
              <motion.a
                whileHover={{ scale: 1.04, y: -3 }}
                whileTap={{ scale: 0.97 }}
                className="btn-primary px-12 py-5 rounded-xl text-lg font-semibold relative overflow-hidden group text-center no-min block"
                style={{ boxShadow: '0 0 50px rgba(6,182,212,0.4), 0 0 100px rgba(139,92,246,0.2)' }}
              >
                <span className="relative z-10 text-white">Launch Career OS — Free</span>
                <div className="absolute inset-0 bg-white/10 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-300" />
              </motion.a>
            </Link>
            <Link href="/signup" passHref legacyBehavior>
              <motion.a
                whileHover={{ scale: 1.04, y: -3 }}
                whileTap={{ scale: 0.97 }}
                className="btn-secondary px-12 py-5 rounded-xl text-lg font-semibold text-center no-min block text-slate-300"
              >
                Schedule a Demo
              </motion.a>
            </Link>
          </div>

          {/* Trust signals */}
          <div className="flex flex-wrap justify-center gap-4 sm:gap-8 text-sm text-slate-500">
            {[
              { icon: '✓', text: 'No credit card required' },
              { icon: '✓', text: '14-day free trial' },
              { icon: '✓', text: 'Cancel anytime' },
              { icon: '✓', text: 'SOC 2 compliant' },
            ].map((item, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <span className="text-cyan-500">{item.icon}</span>
                {item.text}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
