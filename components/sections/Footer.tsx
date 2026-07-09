'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';

const footerLinks = {
  Product: ['Skill Galaxy', 'AI Navigator', 'Career Timeline', 'Market Intel', 'Integrations'],
  Company: ['About', 'Blog', 'Careers', 'Press', 'Partners'],
  Resources: ['Documentation', 'API Reference', 'Status', 'Community', 'Changelog'],
  Legal: ['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'GDPR', 'Security'],
};

const socials = [
  {
    name: 'Twitter',
    href: '#',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    href: '#',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
  {
    name: 'GitHub',
    href: '#',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
      </svg>
    ),
  },
];

export default function Footer() {
  return (
    <footer className="relative bg-space border-t border-white/5 overflow-hidden" aria-label="Site footer">
      <div className="absolute inset-0 bg-gradient-to-t from-space-light/50 to-transparent" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />

      <div className="relative max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-10 mb-16">
          {/* Brand */}
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-3 mb-4 group w-fit">
              <div className="relative w-9 h-9">
                <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 opacity-80" />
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
              <span className="font-display font-bold text-lg">
                <span className="text-white">Career</span>
                <span className="text-gradient-cyan ml-0.5">OS</span>
              </span>
            </Link>
            <p className="text-sm text-slate-500 leading-relaxed mb-5 max-w-xs">
              The AI-powered operating system for your professional future.
              Navigate every step with intelligence.
            </p>

            {/* Socials */}
            <div className="flex gap-3">
              {socials.map((s) => (
                <motion.a
                  key={s.name}
                  href={s.href}
                  whileHover={{ scale: 1.1, y: -2 }}
                  className="w-9 h-9 glass rounded-lg flex items-center justify-center text-slate-400 hover:text-cyan-400 hover:border-cyan-500/30 transition-all duration-200"
                  aria-label={s.name}
                >
                  {s.icon}
                </motion.a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {(() => {
            const footerRoutes: Record<string, string> = {
              'Skill Galaxy': '/dashboard',
              'AI Navigator': '/copilot',
              'Career Timeline': '/roadmap',
              'Market Intel': '/job-match',
              'Integrations': '/applications',
              'About': '/dashboard',
              'Blog': '/dashboard',
              'Careers': '/dashboard',
              'Press': '/dashboard',
              'Partners': '/dashboard',
              'Documentation': '/dashboard',
              'API Reference': '/dashboard',
              'Status': '/dashboard',
              'Community': '/dashboard',
              'Changelog': '/dashboard',
              'Privacy Policy': '/dashboard',
              'Terms of Service': '/dashboard',
              'Cookie Policy': '/dashboard',
              'GDPR': '/dashboard',
              'Security': '/dashboard',
            };

            return Object.entries(footerLinks).map(([group, links]) => (
              <div key={group}>
                <div className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-4" id={`footer-${group.toLowerCase()}`}>{group}</div>
                <ul className="space-y-2.5" aria-labelledby={`footer-${group.toLowerCase()}`}>
                  {links.map((link) => (
                    <li key={link}>
                      <Link
                        href={footerRoutes[link] || '/dashboard'}
                        className="text-sm text-slate-500 hover:text-slate-300 transition-colors duration-150 no-min"
                      >
                        {link}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ));
          })()}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-sm text-slate-600">
            © 2026 Career OS, Inc. All rights reserved.
          </div>
          <div className="flex items-center gap-2 glass rounded-full px-4 py-2 text-sm text-slate-500">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            All systems operational
          </div>
          <div className="text-sm text-slate-600">
            Built with <span className="text-cyan-500">♥</span> for ambitious professionals
          </div>
        </div>
      </div>
    </footer>
  );
}
