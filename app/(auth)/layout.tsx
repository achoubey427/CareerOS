import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Auth — Career OS',
  description: 'Sign in or create your Career OS account.',
};

/**
 * Auth route group layout.
 * Full-height dark background, centered content, no Navbar/Footer.
 * Includes the CareerOS logo linking back to the homepage.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-space overflow-hidden px-4 py-12">

      {/* Animated background grid */}
      <div className="absolute inset-0 cyber-grid-animated opacity-20 pointer-events-none" />

      {/* Radial glow background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(6,182,212,0.08),transparent)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_80%_80%,rgba(139,92,246,0.06),transparent)] pointer-events-none" />

      {/* Floating ambient orbs */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 bg-cyan-500/4 rounded-full blur-3xl animate-pulse pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-violet-500/4 rounded-full blur-3xl animate-pulse pointer-events-none" style={{ animationDelay: '1.5s' }} />

      {/* Logo header */}
      <div className="relative z-10 mb-10">
        <Link href="/" className="flex items-center gap-3 group no-min" aria-label="Return to Career OS homepage">
          <div className="relative w-9 h-9">
            <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 opacity-30 group-hover:opacity-50 transition-opacity" />
            <div className="absolute inset-0.5 rounded-md bg-space flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="10" cy="10" r="3" fill="#06b6d4" />
                <path d="M10 2 A8 8 0 0 1 18 10" stroke="#06b6d4" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                <path d="M10 18 A8 8 0 0 1 2 10" stroke="#8b5cf6" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                <circle cx="10" cy="2" r="1.5" fill="#22d3ee" />
                <circle cx="10" cy="18" r="1.5" fill="#a78bfa" />
              </svg>
            </div>
          </div>
          <span className="font-display font-bold text-xl tracking-tight">
            <span className="text-white">Career</span>
            <span
              className="ml-0.5 bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent"
            >
              OS
            </span>
          </span>
        </Link>
      </div>

      {/* Auth form content */}
      <div className="relative z-10 w-full flex justify-center">
        {children}
      </div>
    </div>
  );
}
