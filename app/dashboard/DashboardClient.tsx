'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';
import dynamic from 'next/dynamic';

import SkillManagerDrawer from '@/components/sections/SkillManagerDrawer';
import { Skill } from '@/components/three/SkillPlanets';

// Dynamically import Three.js Skill Galaxy Canvas to prevent SSR failures
const SkillPlanets = dynamic(() => import('@/components/three/SkillPlanets'), { ssr: false });

interface ResumeAnalysis {
  user_id: string;
  resume_text: string | null;
  resume_score: number | null;
  ats_score: number | null;
  strengths: string[];
  weaknesses: string[];
  missing_skills: string[];
  suggestions: string[];
  analysis_status: 'pending' | 'completed' | 'failed';
  analyzed_at: string | null;
}

interface OptimizedResume {
  user_id: string;
  original_resume: string;
  optimized_resume: string;
  ats_before: number;
  ats_after: number;
  optimization_score: number;
  ats_improvements: string[];
  created_at: string;
}

interface DashboardClientProps {
  user: User;
  profile: any;
  analysis: ResumeAnalysis | null;
  optimizedResume: OptimizedResume | null;
  initialSkills: Skill[];
  initialRoadmap?: any;
  applications?: any[];
  interviewSessions?: any[];
  tailoredResumes?: any[];
}

const quickActions = [
  { label: 'Job Match Analyzer', icon: '🎯', href: '/job-match', color: '#10b981', desc: 'Compare resume against job requirements' },
  { label: 'Update Skills', icon: '💡', href: '#', color: '#22d3ee', desc: 'Manage your skills universe' },
  { label: 'AI Navigator', icon: '🤖', href: '/copilot', color: '#a78bfa', desc: 'Ask Nexus about your path' },
  { label: 'Career Roadmap', icon: '🗺️', href: '/roadmap', color: '#fbbf24', desc: 'Step-by-step career timeline checklist' },
  { label: 'AI Interview Coach', icon: '🗣️', href: '/interview', color: '#ec4899', desc: 'Practice mock interviews with real-time AI feedback' },
  { label: 'AI Application Tracker', icon: '💼', href: '/applications', color: '#06b6d4', desc: 'Track job pipeline, schedule interviews, and log prep events' },
  { label: 'Resume Optimizer', icon: '📝', href: '/resume/optimize', color: '#14b8a6', desc: 'Optimize resume section-by-section using Gemini AI' },
  { label: 'Career Analytics', icon: '📊', href: '/analytics', color: '#c084fc', desc: 'Review historical performance trends & insights' },
];

/**
 * DashboardClient — interactive dashboard UI after authentication.
 * Integrates 3D WebGL Skill Planets canvas and slide-over Skill manager drawer.
 */
export default function DashboardClient({ user, profile, analysis, optimizedResume, initialSkills, initialRoadmap = null, applications = [], interviewSessions = [], tailoredResumes = [] }: DashboardClientProps) {
  const [signingOut, setSigningOut] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzingStep, setAnalyzingStep] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Skills and Drawer States
  const [skills, setSkills] = useState<Skill[]>(initialSkills);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const router = useRouter();
  const supabase = createClient();

  const refreshSkills = async () => {
    try {
      const response = await fetch('/api/skills');
      if (response.ok) {
        const data = await response.json();
        setSkills(data);
      }
    } catch (err) {
      console.error('Failed to refresh skills:', err);
    }
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setError(null);

    setAnalyzingStep('[1/3] Extracting Resume');
    await new Promise((r) => setTimeout(r, 1200));

    setAnalyzingStep('[2/3] AI Analysis');
    await new Promise((r) => setTimeout(r, 1200));

    setAnalyzingStep('[3/3] Generating Report');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to complete resume analysis.');
      }

      router.push('/analysis');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred during resume analysis.');
    } finally {
      setAnalyzing(false);
      setAnalyzingStep('');
    }
  };

  const completionRate = profile?.profile_completion_percentage ?? 0;

  // Calculate Real-time Skill Metrics
  const activeSkillsCount = skills.filter((s) => !s.is_recommended).length;
  const recommendedCount = skills.filter((s) => s.is_recommended).length;
  const careerReadiness = (activeSkillsCount + recommendedCount) > 0
    ? Math.round((activeSkillsCount / (activeSkillsCount + recommendedCount)) * 100)
    : 100;

  const metrics = [
    {
      label: 'Resume Score',
      value: analysis?.resume_score !== null && analysis?.resume_score !== undefined ? String(analysis.resume_score) : '—',
      unit: '/100',
      delta: analysis?.resume_score !== null && analysis?.resume_score !== undefined ? 'AI Audited' : 'Pending',
      color: '#22d3ee',
      icon: '⚡',
      href: '/resume/optimize'
    },
    {
      label: 'ATS Alignment',
      value: analysis?.ats_score !== null && analysis?.ats_score !== undefined ? String(analysis.ats_score) : '—',
      unit: '%',
      delta: analysis?.ats_score !== null && analysis?.ats_score !== undefined ? 'Optimized' : 'Pending',
      color: '#a78bfa',
      icon: '🎯',
      href: '/job-match'
    },
    {
      label: 'Career Readiness',
      value: String(careerReadiness),
      unit: '%',
      delta: careerReadiness >= 85 ? 'High' : careerReadiness >= 65 ? 'Moderate' : 'Low',
      color: '#fbbf24',
      icon: '🚀',
      href: '/analytics'
    },
    {
      label: 'Active Skills',
      value: String(activeSkillsCount),
      unit: 'skills',
      delta: 'Tracked',
      color: '#34d399',
      icon: '💡',
      onClick: () => setIsDrawerOpen(true)
    },
    {
      label: 'Recommended Gaps',
      value: String(recommendedCount),
      unit: 'gaps',
      delta: recommendedCount > 0 ? 'Action Req' : 'Optimized',
      color: '#f472b6',
      icon: '🪐',
      onClick: () => setIsDrawerOpen(true)
    },
    {
      label: 'Roadmap Progress',
      value: initialRoadmap?.progress_percentage !== undefined && initialRoadmap?.progress_percentage !== null ? String(initialRoadmap.progress_percentage) : '—',
      unit: '%',
      delta: initialRoadmap ? (initialRoadmap.status === 'completed' ? 'Completed' : 'Active') : 'Not Started',
      color: '#f43f5e',
      icon: '🗺️',
      href: '/roadmap'
    },
    {
      label: 'Profile Completion',
      value: String(completionRate),
      unit: '%',
      delta: completionRate === 100 ? 'Complete' : 'Pending',
      color: '#c084fc',
      icon: '✦',
      href: '/profile'
    },
  ];

  const displayName = profile?.full_name ?? user.user_metadata?.full_name as string | undefined
    ?? user.email?.split('@')[0]
    ?? 'Commander';

  const avatar = profile?.avatar_url ?? user.user_metadata?.avatar_url as string | undefined;
  const initials = (displayName as string).split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

  const handleSignOut = async () => {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-space text-white select-none">
      {/* Cyber grid background */}
      <div className="fixed inset-0 cyber-grid-animated opacity-15 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,rgba(6,182,212,0.06),transparent)] pointer-events-none" />

      {/* Top navigation bar */}
      <header className="relative z-10 border-b border-white/[0.06]" style={{ backdropFilter: 'blur(20px)', background: 'rgba(2,8,23,0.8)' }}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 no-min" aria-label="Career OS home">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/20 to-violet-600/20 border border-cyan-500/30 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="10" cy="10" r="3" fill="#06b6d4" />
                <path d="M10 2 A8 8 0 0 1 18 10" stroke="#06b6d4" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                <path d="M10 18 A8 8 0 0 1 2 10" stroke="#8b5cf6" strokeWidth="1.5" strokeLinecap="round" fill="none" />
              </svg>
            </div>
            <span className="font-display font-bold text-lg">
              <span className="text-white">Career</span>
              <span className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">OS</span>
            </span>
          </Link>

          {/* System status badge */}
          <div className="hidden sm:flex items-center gap-2 glass rounded-full px-3 py-1.5 border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs text-slate-400 font-mono">SYSTEM ONLINE</span>
          </div>

          {/* User + sign out */}
          <div className="flex items-center gap-3">
            <Link
              href="/profile"
              className="flex items-center gap-3 glass rounded-xl px-3 py-2 border border-white/10 hover:border-cyan-500/30 hover:bg-cyan-500/[0.02] transition-all duration-200 no-min"
              title="View & Edit Profile"
            >
              {/* Avatar */}
              <div className="w-7 h-7 rounded-lg overflow-hidden flex-shrink-0">
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatar} alt={displayName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-cyan-500 to-violet-600 flex items-center justify-center text-xs font-bold text-white">
                    {initials}
                  </div>
                )}
              </div>
              <div className="hidden sm:block">
                <div className="text-xs font-semibold text-white leading-none">{displayName}</div>
                <div className="text-[10px] text-slate-500 mt-0.5 font-mono">{user.email}</div>
              </div>
            </Link>

            <Link href="/profile" passHref legacyBehavior>
              <motion.a
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-cyan-400 border border-white/10 hover:border-cyan-500/30 transition-all duration-200 no-min"
                style={{ background: 'rgba(255,255,255,0.03)' }}
                aria-label="Edit Profile"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span className="hidden sm:block">Profile</span>
              </motion.a>
            </Link>

            <Link href="/analytics" passHref legacyBehavior>
              <motion.a
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-cyan-400 border border-white/10 hover:border-cyan-500/30 transition-all duration-200 no-min"
                style={{ background: 'rgba(255,255,255,0.03)' }}
                aria-label="Career Analytics"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z" />
                </svg>
                <span className="hidden sm:block">Analytics</span>
              </motion.a>
            </Link>

            <motion.button
              onClick={handleSignOut}
              disabled={signingOut}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-red-400 border border-white/10 hover:border-red-500/30 transition-all duration-200 no-min"
              style={{ background: 'rgba(255,255,255,0.03)' }}
              aria-label="Sign out"
            >
              {signingOut ? (
                <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : (
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              )}
              <span className="hidden sm:block">{signingOut ? 'Signing out...' : 'Sign out'}</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 py-10">

        {/* Welcome header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1.5 border border-cyan-500/20 mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-xs text-cyan-300 font-medium">Command Center</span>
          </div>
          <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mb-2">
            Welcome back,{' '}
            <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
              {displayName.split(' ')[0]}
            </span>
          </h1>
          <p className="text-slate-400 text-sm">Your career trajectory is on track. Here&apos;s your status overview.</p>
        </motion.div>

        {/* Metrics grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4 mb-8">
          {metrics.map((m, i) => {
            const cardContent = (
              <>
                <div className="hud-corner hud-corner-tl" style={{ borderColor: m.color + '60' }} />
                <div className="hud-corner hud-corner-br" style={{ borderColor: m.color + '60' }} />
                <div className="flex items-center justify-between mb-3">
                  <span className="text-lg">{m.icon}</span>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ color: '#34d399', background: 'rgba(52,211,153,0.1)' }}>
                    {m.delta}
                  </span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold font-display" style={{ color: m.color }}>{m.value}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{m.unit}</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-1 uppercase font-mono tracking-wider">{m.label}</div>
              </>
            );

            if (m.href) {
              return (
                <Link href={m.href} key={m.label} passHref legacyBehavior>
                  <motion.a
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 + i * 0.05 }}
                    className="glass-card rounded-2xl p-5 relative overflow-hidden hologram-panel cursor-pointer hover:border-white/20 transition-all hover:scale-[1.02] block no-min"
                    style={{ borderColor: m.color + '25' }}
                  >
                    {cardContent}
                  </motion.a>
                </Link>
              );
            }

            return (
              <motion.div
                key={m.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + i * 0.05 }}
                onClick={m.onClick}
                className="glass-card rounded-2xl p-5 relative overflow-hidden hologram-panel cursor-pointer hover:border-white/20 transition-all hover:scale-[1.02] block"
                style={{ borderColor: m.color + '25' }}
              >
                {cardContent}
              </motion.div>
            );
          })}
        </div>

        {/* Application Tracker Funnel Metrics */}
        {(() => {
          const totalApps = applications.length;
          const responseCount = applications.filter((app: any) => 
            !['Wishlist', 'Preparing', 'Applied'].includes(app.status)
          ).length;
          const responseRate = totalApps > 0 ? Math.round((responseCount / totalApps) * 100) : 0;

          const interviewCount = applications.filter((app: any) => 
            ['Interview', 'Offer', 'Accepted'].includes(app.status)
          ).length;
          const interviewRate = totalApps > 0 ? Math.round((interviewCount / totalApps) * 100) : 0;

          const offerCount = applications.filter((app: any) => 
            ['Offer', 'Accepted'].includes(app.status)
          ).length;
          const offerRate = totalApps > 0 ? Math.round((offerCount / totalApps) * 100) : 0;

          const appsWithMatch = applications.filter((app: any) => app.job_match?.match_score);
          const avgAts = appsWithMatch.length > 0
            ? Math.round(appsWithMatch.reduce((sum: number, app: any) => sum + (app.job_match?.match_score || 0), 0) / appsWithMatch.length)
            : 0;

          let totalIntScore = 0;
          let totalIntCount = 0;
          applications.forEach((app: any) => {
            app.interview_sessions?.forEach((s: any) => {
              if (s.overall_score) {
                totalIntScore += s.overall_score;
                totalIntCount++;
              }
            });
          });
          const avgInterview = totalIntCount > 0 ? Math.round(totalIntScore / totalIntCount) : 0;

          const trackerMetrics = [
            { label: 'Applications', value: String(totalApps), unit: 'roles', delta: 'Active', color: '#06b6d4', icon: '💼' },
            { label: 'Response Rate', value: String(responseRate), unit: '%', delta: totalApps > 0 ? 'Hiring Funnel' : 'No Data', color: '#3b82f6', icon: '📈' },
            { label: 'Interview Rate', value: String(interviewRate), unit: '%', delta: totalApps > 0 ? 'Mock Link' : 'No Data', color: '#8b5cf6', icon: '🗣️' },
            { label: 'Offer Rate', value: String(offerRate), unit: '%', delta: totalApps > 0 ? 'Success' : 'No Data', color: '#10b981', icon: '🏆' },
            { label: 'Avg ATS Score', value: avgAts > 0 ? String(avgAts) : '—', unit: '%', delta: avgAts > 0 ? 'ATS Matcher' : 'No Data', color: '#f59e0b', icon: '🎯' },
            { label: 'Avg Mock Score', value: avgInterview > 0 ? String(avgInterview) : '—', unit: '/100', delta: avgInterview > 0 ? 'Coach Audited' : 'No Data', color: '#ec4899', icon: '⭐' }
          ];

          return (
            <div className="mb-10">
              <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1.5 border border-cyan-500/20 mb-4">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-xs text-cyan-300 font-medium">Hiring Funnel Analytics</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {trackerMetrics.map((m, idx) => (
                  <motion.div
                    key={m.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 + idx * 0.05 }}
                    className="glass-card rounded-2xl p-5 relative overflow-hidden hologram-panel"
                    style={{ borderColor: m.color + '25' }}
                  >
                    <div className="hud-corner hud-corner-tl" style={{ borderColor: m.color + '60' }} />
                    <div className="hud-corner hud-corner-br" style={{ borderColor: m.color + '60' }} />
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-lg">{m.icon}</span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full" style={{ color: '#34d399', background: 'rgba(52,211,153,0.1)' }}>
                        {m.delta}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-2xl font-bold font-display" style={{ color: m.color }}>{m.value}</span>
                      <span className="text-[10px] text-slate-500 font-mono">{m.unit}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1 uppercase font-mono tracking-wider">{m.label}</div>
                  </motion.div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Interview Simulator Summary Widget */}
        {(() => {
          const completedInterviews = interviewSessions.filter((s: any) => s.status === 'completed');
          const avgScore = completedInterviews.length > 0
            ? Math.round(completedInterviews.reduce((sum: number, s: any) => sum + (s.overall_score ?? 0), 0) / completedInterviews.length)
            : null;
          const inProgress = interviewSessions.filter((s: any) => s.status === 'in_progress' || s.status === 'pending');
          const typeColors: Record<string, string> = {
            technical: '#06b6d4',
            behavioral: '#8b5cf6',
            system_design: '#f59e0b',
            general: '#ec4899',
          };
          return (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35 }}
              className="mb-10"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1.5 border border-pink-500/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-400 animate-pulse" />
                  <span className="text-xs text-pink-300 font-medium">AI Interview Coach</span>
                </div>
                <Link href="/interview" className="text-xs text-slate-400 hover:text-cyan-400 transition-colors font-mono uppercase tracking-wider no-min">
                  Open Coach →
                </Link>
              </div>

              <div className="glass-card rounded-2xl p-6 border-white/[0.04] relative overflow-hidden">
                <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(236,72,153,0.3)' }} />
                <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(236,72,153,0.3)' }} />

                {interviewSessions.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-3xl mb-3 select-none">🗣️</div>
                    <p className="text-sm font-semibold text-slate-400">No interview sessions yet</p>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                      Start your first AI mock interview to practice and get real-time coaching feedback.
                    </p>
                    <Link
                      href="/interview"
                      className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-xl bg-pink-500/10 border border-pink-500/30 text-pink-400 text-xs font-bold hover:bg-pink-500/20 transition-all no-min"
                    >
                      Start First Session
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    {/* Stats column */}
                    <div className="md:col-span-3 grid grid-cols-2 md:grid-cols-1 gap-3">
                      <div className="p-3 rounded-xl bg-slate-950/40 border border-white/5">
                        <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Total Sessions</div>
                        <div className="text-xl font-bold text-white font-mono mt-1">{interviewSessions.length}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-950/40 border border-white/5">
                        <div className="text-[10px] text-slate-500 font-mono uppercase tracking-wider">Avg Score</div>
                        <div className="text-xl font-bold font-mono mt-1" style={{ color: '#ec4899' }}>
                          {avgScore !== null ? `${avgScore}/100` : '—'}
                        </div>
                      </div>
                      {inProgress.length > 0 && (
                        <div className="p-3 rounded-xl bg-yellow-500/5 border border-yellow-500/20 md:col-span-1">
                          <div className="text-[10px] text-yellow-400 font-mono uppercase tracking-wider">In Progress</div>
                          <div className="text-sm font-bold text-yellow-300 mt-1">{inProgress.length} active</div>
                          <Link href={`/interview/session?id=${inProgress[0].id}`} className="text-[10px] text-cyan-400 font-mono hover:text-cyan-300 mt-1 inline-block no-min">Resume →</Link>
                        </div>
                      )}
                    </div>

                    {/* Sessions list */}
                    <div className="md:col-span-9 space-y-2.5">
                      {interviewSessions.slice(0, 4).map((s: any) => {
                        const isCompleted = s.status === 'completed';
                        const dateStr = new Date(s.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
                        const typeColor = typeColors[s.interview_type] ?? '#94a3b8';
                        return (
                          <Link
                            key={s.id}
                            href={isCompleted ? `/interview` : `/interview/session?id=${s.id}`}
                            className="flex items-center justify-between gap-4 p-3.5 rounded-xl border border-white/5 bg-slate-950/20 hover:border-white/10 hover:bg-slate-900/10 transition-all group no-min"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: typeColor }} />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-slate-200 group-hover:text-cyan-300 transition-colors capitalize truncate">
                                  {s.interview_type.replace('_', ' ')} — {s.target_role}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono mt-0.5">{dateStr} · {s.difficulty}</div>
                              </div>
                            </div>
                            <div className="text-right flex-shrink-0">
                              {isCompleted ? (
                                <span className="text-xs font-bold font-mono" style={{ color: typeColor }}>{s.overall_score}/100</span>
                              ) : (
                                <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded border border-yellow-500/20 bg-yellow-500/10 text-yellow-400 animate-pulse">
                                  Active
                                </span>
                              )}
                            </div>
                          </Link>
                        );
                      })}
                      {interviewSessions.length > 4 && (
                        <Link href="/interview" className="text-xs text-slate-500 hover:text-cyan-400 transition-colors font-mono no-min block text-center pt-1">
                          View all {interviewSessions.length} sessions →
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })()}

        {/* Two-column layout grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Command actions & Notices */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Command actions grid */}
            <div className="glass-card rounded-2xl p-6 border-white/[0.04] relative overflow-hidden">
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-br" />
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Command Actions</h2>
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map((action) => {
                  const isUpdateSkills = action.label === 'Update Skills';
                  return (
                    <motion.button
                      key={action.label}
                      onClick={(e) => {
                        e.preventDefault();
                        if (isUpdateSkills) {
                          setIsDrawerOpen(true);
                        } else if (action.href !== '#') {
                          router.push(action.href);
                        }
                      }}
                      whileHover={{ scale: 1.02, y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      className="glass-card rounded-xl p-4 text-left cursor-pointer group no-min w-full flex flex-col items-start border border-white/5 hover:border-cyan-500/20"
                    >
                      <div className="text-2xl mb-2">{action.icon}</div>
                      <div className="text-sm font-semibold text-white mb-1 group-hover:text-cyan-300 transition-colors">{action.label}</div>
                      <div className="text-[10px] text-slate-500 line-clamp-2">{action.desc}</div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Setup notice */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="rounded-2xl border border-cyan-500/20 p-6 relative overflow-hidden"
              style={{ background: 'rgba(6,182,212,0.04)', backdropFilter: 'blur(12px)' }}
            >
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-br" />
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-semibold text-white mb-1">Authentication System Active</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    You&apos;re signed in as <span className="text-cyan-400 font-medium">{user.email}</span>.
                    {' '}The full dashboard is ready to be connected to CareerOS features.
                    {' '}Navigate back to the{' '}
                    <Link href="/" className="text-violet-400 hover:text-violet-300 transition-colors no-min">
                      landing page →
                    </Link>
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Resume Status Card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
              className="rounded-2xl border border-violet-500/20 p-6 relative overflow-hidden"
              style={{ background: 'rgba(139,92,246,0.04)', backdropFilter: 'blur(12px)' }}
            >
              <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(139,92,246,0.4)' }} />
              <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(139,92,246,0.4)' }} />
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center flex-shrink-0 text-lg">
                  📄
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-white mb-1">Resume Status</h3>
                  
                  {profile?.resume_file_name ? (
                    // Resume Uploaded Case
                    <div className="space-y-3">
                      <p className="text-sm text-slate-300 flex items-center gap-1.5 font-medium">
                        Uploaded <span className="text-green-400">✅</span>
                      </p>
                      <p className="text-xs text-slate-500 truncate font-mono">
                        File: {profile.resume_file_name}
                      </p>

                      {analysis && analysis.analysis_status === 'completed' ? (
                        // Case 1: Successfully Analyzed
                        <div className="space-y-3 pt-1">
                          <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl border border-white/5 bg-white/[0.01] text-xs font-mono">
                            <div>
                              <span className="text-slate-500 block uppercase tracking-wider text-[9px]">Resume Score</span>
                              <span className="text-cyan-400 font-bold text-sm">{analysis.resume_score}%</span>
                            </div>
                            <div>
                              <span className="text-slate-500 block uppercase tracking-wider text-[9px]">ATS Score</span>
                              <span className="text-violet-400 font-bold text-sm">{analysis.ats_score}%</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <Link
                              href="/analysis"
                              className="px-4 py-2 rounded-lg bg-violet-600/80 hover:bg-violet-500 text-xs font-bold text-white transition-all no-min"
                            >
                              View Analysis
                            </Link>
                            {optimizedResume && (
                              <Link
                                href="/optimized-resume"
                                className="px-4 py-2 rounded-lg bg-cyan-600/80 hover:bg-cyan-500 text-xs font-bold text-white transition-all no-min"
                              >
                                View Optimized Resume
                              </Link>
                            )}
                            <Link
                              href="/profile"
                              className="text-xs text-slate-400 hover:text-white transition-colors no-min"
                            >
                              Manage Resume →
                            </Link>
                          </div>

                          {tailoredResumes && tailoredResumes.length > 0 && (
                            <div className="border-t border-white/5 pt-2 mt-2 space-y-1.5">
                              <div className="text-[10px] text-slate-400 font-mono">
                                TAILORED RESUMES: <span className="text-cyan-400 font-bold font-mono">{tailoredResumes.length} versions</span>
                              </div>
                              <div className="text-[10px] text-slate-500 truncate">
                                Latest: <span className="text-slate-300 font-medium">{tailoredResumes[0].job_match?.job_title}</span> at <span className="text-slate-300 font-medium">{tailoredResumes[0].job_match?.company_name}</span>
                              </div>
                              <Link
                                href={`/job-match?matchId=${tailoredResumes[0].job_match_id}&tab=tailored`}
                                className="px-4 py-2 rounded-lg bg-emerald-600/85 hover:bg-emerald-500 text-xs font-bold text-white transition-all no-min text-center w-full block mt-2"
                              >
                                Open Tailored Resume
                              </Link>
                            </div>
                          )}
                        </div>
                      ) : (
                        // Case 2: Uploaded but NOT analyzed (or failed/pending)
                        <div className="space-y-3 pt-1">
                          {analysis?.analysis_status === 'failed' ? (
                            <div className="text-xs text-red-400 leading-relaxed p-2.5 rounded-xl border border-red-500/10 bg-red-500/5">
                              ⚠️ Last analysis attempt failed. {error || 'Please try again.'}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-400">
                              Resume is ready for AI evaluation. Run analysis to audit compatibility.
                            </p>
                          )}
                          
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              onClick={handleAnalyze}
                              disabled={analyzing}
                              className="px-4 py-2 rounded-lg bg-cyan-600/80 hover:bg-cyan-500 text-xs font-bold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed no-min"
                            >
                              Analyze Resume
                            </button>
                            <Link
                              href="/profile"
                              className="text-xs text-slate-400 hover:text-white transition-colors no-min"
                            >
                              Manage Resume →
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    // Case 3: No Resume Uploaded
                    <div className="space-y-2">
                      <p className="text-sm text-slate-300 flex items-center gap-1.5 font-medium">
                        Not Uploaded <span className="text-red-400">❌</span>
                      </p>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Upload your resume to activate AI analysis and job matching.
                      </p>
                      <Link
                        href="/profile"
                        className="inline-block px-4 py-2 rounded-lg bg-violet-600/80 hover:bg-violet-500 text-xs font-bold text-white transition-all no-min mt-1"
                      >
                        Upload Resume
                      </Link>
                    </div>
                  )}
                  
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right Column: 3D Skill Galaxy Canvas Card */}
          <div className="lg:col-span-7 h-full">
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="glass-card rounded-3xl border border-cyan-500/20 relative overflow-hidden h-[540px] flex flex-col p-6 bg-slate-950/20 backdrop-blur-md"
              style={{ boxShadow: '0 30px 60px rgba(0,0,0,0.6), inset 0 0 0 1px rgba(6,182,212,0.1)' }}
            >
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-tr" />
              <div className="hud-corner hud-corner-bl" />
              <div className="hud-corner hud-corner-br" />

              {/* Card Header */}
              <div className="flex items-center justify-between z-10 mb-2">
                <div>
                  <h3 className="font-semibold text-white text-base">🪐 Skills Universe Galaxy</h3>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">DYNAMIC 3D WebGL ORBITAL TELEMETRY</p>
                </div>
                <button
                  onClick={() => setIsDrawerOpen(true)}
                  className="px-3.5 py-1.5 rounded-lg border border-cyan-500/30 hover:border-cyan-500/60 bg-cyan-950/40 text-cyan-400 hover:text-white transition-all text-xs font-mono font-bold z-20 shadow-[0_0_12px_rgba(6,182,212,0.1)]"
                >
                  Manage Skills
                </button>
              </div>

              {/* Dynamic canvas component */}
              <div className="flex-1 min-h-0 relative z-10">
                <SkillPlanets skills={skills} />
              </div>

              {/* Skill Universe Legend */}
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-3 border-t border-white/5 text-[9px] font-mono text-slate-500 z-10 select-none">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                  <span>Framework</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                  <span>Language</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
                  <span>Database</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400" />
                  <span>Cloud</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-400" />
                  <span>Tool</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                  <span>Soft Skill</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-orange-400" />
                  <span>Leadership</span>
                </div>
                <div className="flex items-center gap-1.5 flex-row border-l border-white/10 pl-3">
                  <span className="w-2 h-2 rounded-full border border-dashed border-amber-500 bg-amber-500/20 animate-pulse" />
                  <span className="text-amber-500 font-bold uppercase tracking-wider text-[8px]">Missing Gap</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>

      </main>

      {/* Slide-over Skills Drawer */}
      <SkillManagerDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        skills={skills}
        onSkillsChange={refreshSkills}
      />

      {/* AI Analyzing Overlay */}
      <AnimatePresence>
        {analyzing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-space/85 backdrop-blur-md z-50 flex flex-col items-center justify-center gap-4"
          >
            <svg className="w-12 h-12 animate-spin text-violet-500 mb-2" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <h2 className="text-xl font-bold font-display text-white">System Processing</h2>
            <p className="text-sm font-mono text-cyan-400 animate-pulse">{analyzingStep}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
