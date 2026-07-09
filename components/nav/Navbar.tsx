'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';

const navLinks = [
  { href: '#features', label: 'Features' },
  { href: '#premium', label: 'Premium' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#contact', label: 'Contact' },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on Escape key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen) setMobileOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [mobileOpen]);

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, ease: 'easeOut' }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled
          ? 'py-3 glass border-b border-white/10'
          : 'py-5 bg-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="relative w-9 h-9">
            <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 opacity-30 group-hover:opacity-45 transition-opacity" />
            <div className="absolute inset-0.5 rounded-md bg-space flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <circle cx="10" cy="10" r="3" fill="#06b6d4" />
                <path d="M10 2 A8 8 0 0 1 18 10" stroke="#06b6d4" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                <path d="M10 18 A8 8 0 0 1 2 10" stroke="#8b5cf6" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                <circle cx="10" cy="2" r="1.5" fill="#22d3ee" />
                <circle cx="10" cy="18" r="1.5" fill="#a78bfa" />
              </svg>
            </div>
          </div>
          <span className="font-display font-bold text-lg tracking-tight">
            <span className="text-white">Career</span>
            <span className="text-gradient-cyan ml-0.5">OS</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8" aria-label="Primary navigation">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm text-slate-400 hover:text-cyan-400 transition-colors duration-200 font-medium tracking-wide no-min"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* CTA Buttons & HUD Telemetry */}
        <div className="hidden md:flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-2 font-mono text-[9px] text-slate-500 border border-white/5 px-2.5 py-1 rounded bg-slate-950/20 select-none mr-2">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span>SYS_OS: v4.1</span>
            <span className="text-slate-700">|</span>
            <span className="text-cyan-400">CONN: ACTIVE</span>
          </div>
          <Link href="/login" className="text-sm text-slate-300 hover:text-white px-4 py-2 rounded-lg transition-colors duration-200 font-medium no-min">
            Login
          </Link>
          <Link href="/signup" passHref legacyBehavior>
            <motion.a
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="btn-primary text-sm px-5 py-2.5 rounded-lg no-min"
            >
              Get Started
            </motion.a>
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          className="md:hidden text-slate-400 hover:text-white transition-colors"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
        >
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            {mobileOpen ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden glass border-t border-white/10 px-6 py-4"
          >
            <nav className="flex flex-col gap-4" aria-label="Mobile navigation">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="text-slate-300 hover:text-cyan-400 transition-colors font-medium py-2 no-min"
                >
                  {link.label}
                </a>
              ))}
              <div className="flex flex-col gap-2 pt-2 border-t border-white/10">
                <Link href="/login" onClick={() => setMobileOpen(false)} className="text-slate-300 hover:text-white text-left py-2 font-medium no-min" aria-label="Login to Career OS">
                  Login
                </Link>
                <Link href="/signup" onClick={() => setMobileOpen(false)} className="btn-primary text-sm py-2.5 rounded-lg text-center no-min" aria-label="Get started with Career OS">
                  Get Started
                </Link>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
