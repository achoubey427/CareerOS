'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { type User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import AnalyticsChart from '@/components/analytics/AnalyticsChart';
import { type AnalyticsData } from '@/lib/services/analytics';

interface AnalyticsClientProps {
  user: User;
  profile: any;
  analytics: AnalyticsData;
}

export default function AnalyticsClient({ user, profile, analytics }: AnalyticsClientProps) {
  const router = useRouter();
  const supabase = createClient();
  const [signingOut, setSigningOut] = useState(false);
  const [activeTab, setActiveTab] = useState<'resume' | 'ats' | 'skills' | 'roadmap'>('resume');

  const displayName = profile?.full_name ?? user.user_metadata?.full_name as string | undefined
    ?? user.email?.split('@')[0]
    ?? 'Commander';

  const avatar = profile?.avatar_url ?? user.user_metadata?.avatar_url as string | undefined;
  const initials = displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);

  const handleSignOut = async () => {
    setSigningOut(true);
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  };

  // Calculate Overall Performance Rating
  const avgPerformance = Math.round(
    ((analytics.kpis.resumeScore.current || 70) +
      (analytics.kpis.atsScore.current || 65) +
      analytics.kpis.careerReadiness.current) / 3
  );

  const ratingGrade =
    avgPerformance >= 90 ? 'Elite (L5)' :
    avgPerformance >= 80 ? 'Superior (L4)' :
    avgPerformance >= 70 ? 'Optimized (L3)' :
    avgPerformance >= 60 ? 'Competitive (L2)' : 'Developing (L1)';

  const ratingColor =
    avgPerformance >= 85 ? 'text-cyan-400' :
    avgPerformance >= 70 ? 'text-violet-400' : 'text-amber-400';

  // Render tiny inline sparklines
  const renderSparkline = (data: number[], color: string) => {
    if (!data || data.length < 2) {
      return (
        <svg className="w-16 h-8 opacity-40" viewBox="0 0 100 30">
          <line x1="0" y1="15" x2="100" y2="15" stroke={color} strokeWidth="1.5" strokeDasharray="3 3" />
        </svg>
      );
    }
    const max = Math.max(...data, 1);
    const min = Math.min(...data, 0);
    const range = max - min || 1;
    const pointsStr = data
      .map((val, idx) => {
        const x = (idx / (data.length - 1)) * 90 + 5;
        const y = 30 - ((val - min) / range) * 20 - 5;
        return `${x},${y}`;
      })
      .join(' ');

    return (
      <svg className="w-16 h-8 overflow-visible" viewBox="0 0 100 30">
        <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pointsStr} />
      </svg>
    );
  };

  return (
    <div className="min-h-screen bg-space text-white select-none">
      {/* Background patterns */}
      <div className="fixed inset-0 cyber-grid-animated opacity-15 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,rgba(139,92,246,0.06),transparent)] pointer-events-none" />

      {/* Top Navbar */}
      <header className="relative z-10 border-b border-white/[0.06]" style={{ backdropFilter: 'blur(20px)', background: 'rgba(2,8,23,0.8)' }}>
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3 no-min" aria-label="Career OS home">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/20 to-violet-600/20 border border-cyan-500/30 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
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

          <div className="flex items-center gap-3">
            <Link
              href="/profile"
              className="flex items-center gap-3 glass rounded-xl px-3 py-2 border border-white/10 hover:border-cyan-500/30 hover:bg-cyan-500/[0.02] transition-all duration-200 no-min"
            >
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

            <motion.button
              onClick={handleSignOut}
              disabled={signingOut}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-red-400 border border-white/10 hover:border-red-500/30 transition-all duration-200 no-min"
              style={{ background: 'rgba(255,255,255,0.03)' }}
            >
              {signingOut ? (
                <div className="w-3.5 h-3.5 border-2 border-slate-500 border-t-red-400 rounded-full animate-spin" />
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

      {/* Main Analytics Container */}
      <main id="main-content" className="relative z-10 max-w-7xl mx-auto px-6 py-10">
        
        {/* Hero Section */}
        <section className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10 pb-8 border-b border-white/[0.06]">
          <div>
            <h1 className="text-3xl font-display font-bold bg-gradient-to-r from-white via-cyan-200 to-violet-300 bg-clip-text text-transparent">
              Career Analytics
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Historical Performance Intelligence & Productivity Diagnostics
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {/* Last Updated Badge */}
            <div className="glass border-white/10 rounded-xl px-4 py-2 flex flex-col text-left">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Last Capture</span>
              <span className="text-xs font-semibold text-cyan-400 font-mono mt-0.5">{analytics.lastUpdated}</span>
            </div>

            {/* Reporting Period */}
            <div className="glass border-white/10 rounded-xl px-4 py-2 flex flex-col text-left">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Reporting Period</span>
              <span className="text-xs font-semibold text-white font-mono mt-0.5">Last 30 Days</span>
            </div>

            {/* Overall Rating Grade */}
            <div className="glass border-cyan-500/20 rounded-xl px-4 py-2 flex flex-col text-left" style={{ background: 'rgba(6,182,212,0.02)' }}>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-mono">Overall Rating</span>
              <span className={`text-xs font-bold font-mono mt-0.5 ${ratingColor}`}>
                {ratingGrade}
              </span>
            </div>
          </div>
        </section>

        {/* KPI Grid Section */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
          
          {/* Card: Resume Score */}
          <div className="glass-card rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-medium text-slate-400">Resume Score</span>
                <h3 className="text-2xl font-bold font-mono mt-1 text-white">
                  {analytics.kpis.resumeScore.current || '—'}
                  <span className="text-xs text-slate-500 font-normal ml-0.5">/100</span>
                </h3>
              </div>
              <span className="text-xl">⚡</span>
            </div>
            
            <div className="flex justify-between items-center mt-5 pt-3 border-t border-white/[0.04]">
              <div className="flex items-center gap-1">
                <span className={`text-xs font-semibold font-mono ${analytics.kpis.resumeScore.trend === 'up' ? 'text-green-400' : analytics.kpis.resumeScore.trend === 'down' ? 'text-red-400' : 'text-slate-400'}`}>
                  {analytics.kpis.resumeScore.trend === 'up' ? '▲' : analytics.kpis.resumeScore.trend === 'down' ? '▼' : '—'}
                  {analytics.kpis.resumeScore.diff !== 0 && ` ${Math.abs(analytics.kpis.resumeScore.diff)}`}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">prev week</span>
              </div>
              {renderSparkline(analytics.kpis.resumeScore.sparkline, '#22d3ee')}
            </div>
          </div>

          {/* Card: ATS Score */}
          <div className="glass-card rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-medium text-slate-400">ATS Alignment</span>
                <h3 className="text-2xl font-bold font-mono mt-1 text-white">
                  {analytics.kpis.atsScore.current || '—'}
                  <span className="text-xs text-slate-500 font-normal ml-0.5">%</span>
                </h3>
              </div>
              <span className="text-xl">🎯</span>
            </div>
            
            <div className="flex justify-between items-center mt-5 pt-3 border-t border-white/[0.04]">
              <div className="flex items-center gap-1">
                <span className={`text-xs font-semibold font-mono ${analytics.kpis.atsScore.trend === 'up' ? 'text-green-400' : analytics.kpis.atsScore.trend === 'down' ? 'text-red-400' : 'text-slate-400'}`}>
                  {analytics.kpis.atsScore.trend === 'up' ? '▲' : analytics.kpis.atsScore.trend === 'down' ? '▼' : '—'}
                  {analytics.kpis.atsScore.diff !== 0 && ` ${Math.abs(analytics.kpis.atsScore.diff)}%`}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">prev week</span>
              </div>
              {renderSparkline(analytics.kpis.atsScore.sparkline, '#a78bfa')}
            </div>
          </div>

          {/* Card: Career Readiness */}
          <div className="glass-card rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-medium text-slate-400">Career Readiness</span>
                <h3 className="text-2xl font-bold font-mono mt-1 text-white">
                  {analytics.kpis.careerReadiness.current}
                  <span className="text-xs text-slate-500 font-normal ml-0.5">%</span>
                </h3>
              </div>
              <span className="text-xl">🚀</span>
            </div>
            
            <div className="flex justify-between items-center mt-5 pt-3 border-t border-white/[0.04]">
              <div className="flex items-center gap-1">
                <span className={`text-xs font-semibold font-mono ${analytics.kpis.careerReadiness.trend === 'up' ? 'text-green-400' : analytics.kpis.careerReadiness.trend === 'down' ? 'text-red-400' : 'text-slate-400'}`}>
                  {analytics.kpis.careerReadiness.trend === 'up' ? '▲' : analytics.kpis.careerReadiness.trend === 'down' ? '▼' : '—'}
                  {analytics.kpis.careerReadiness.diff !== 0 && ` ${Math.abs(analytics.kpis.careerReadiness.diff)}%`}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">prev week</span>
              </div>
              {renderSparkline(analytics.kpis.careerReadiness.sparkline, '#fbbf24')}
            </div>
          </div>

          {/* Card: Roadmap Progress */}
          <div className="glass-card rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-medium text-slate-400">Roadmap Progress</span>
                <h3 className="text-2xl font-bold font-mono mt-1 text-white">
                  {analytics.kpis.roadmapProgress.current}
                  <span className="text-xs text-slate-500 font-normal ml-0.5">%</span>
                </h3>
              </div>
              <span className="text-xl">🗺️</span>
            </div>
            
            <div className="flex justify-between items-center mt-5 pt-3 border-t border-white/[0.04]">
              <div className="flex items-center gap-1">
                <span className={`text-xs font-semibold font-mono ${analytics.kpis.roadmapProgress.trend === 'up' ? 'text-green-400' : analytics.kpis.roadmapProgress.trend === 'down' ? 'text-red-400' : 'text-slate-400'}`}>
                  {analytics.kpis.roadmapProgress.trend === 'up' ? '▲' : analytics.kpis.roadmapProgress.trend === 'down' ? '▼' : '—'}
                  {analytics.kpis.roadmapProgress.diff !== 0 && ` ${Math.abs(analytics.kpis.roadmapProgress.diff)}%`}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">prev week</span>
              </div>
              {renderSparkline(analytics.kpis.roadmapProgress.sparkline, '#f43f5e')}
            </div>
          </div>
        </section>

        {/* Dual Column Layout: Trends + Funnel */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
          
          {/* Column 1 & 2: Historical Trends Chart Board */}
          <div className="lg:col-span-2 glass-card rounded-2xl p-6 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h3 className="text-base font-semibold text-white">Performance Evolution Curves</h3>
              
              {/* Tabs selector */}
              <div className="flex rounded-lg bg-white/5 p-1 border border-white/5">
                {(['resume', 'ats', 'skills', 'roadmap'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-all duration-200 no-min ${activeTab === tab ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' : 'text-slate-400 hover:text-white border border-transparent'}`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* SVG Line Chart Render panel */}
            <div className="h-64 flex items-center justify-center">
              {activeTab === 'resume' && (
                <AnalyticsChart
                  data={analytics.trends.resume}
                  strokeColor="#06b6d4"
                  valueSuffix="/100"
                  hasEnoughData={analytics.hasEnoughData}
                />
              )}
              {activeTab === 'ats' && (
                <AnalyticsChart
                  data={analytics.trends.ats}
                  strokeColor="#a78bfa"
                  valueSuffix="%"
                  hasEnoughData={analytics.hasEnoughData}
                />
              )}
              {activeTab === 'skills' && (
                <AnalyticsChart
                  data={analytics.trends.skills}
                  strokeColor="#34d399"
                  valueSuffix=" skills"
                  hasEnoughData={analytics.hasEnoughData}
                />
              )}
              {activeTab === 'roadmap' && (
                <AnalyticsChart
                  data={analytics.trends.roadmap}
                  strokeColor="#f43f5e"
                  valueSuffix="%"
                  hasEnoughData={analytics.hasEnoughData}
                />
              )}
            </div>
          </div>

          {/* Column 3: Application Funnel Analytics */}
          <div className="glass-card rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-semibold text-white mb-2">Application Funnel</h3>
              <p className="text-xs text-slate-400 mb-6">Conversion stats along pipeline stages</p>
            </div>

            {/* Funnel bars visualization */}
            <div className="space-y-4">
              {[
                { label: 'Wishlist / Research', value: analytics.funnel.wishlist, color: 'from-slate-500 to-slate-400', pct: 100 },
                { label: 'Applied / Sent', value: analytics.funnel.applied, color: 'from-blue-500 to-cyan-400', pct: analytics.funnel.wishlist > 0 ? Math.round((analytics.funnel.applied / analytics.funnel.wishlist) * 100) : 0 },
                { label: 'Interview Screen', value: analytics.funnel.interviewing, color: 'from-violet-500 to-fuchsia-400', pct: analytics.funnel.applied > 0 ? Math.round((analytics.funnel.interviewing / analytics.funnel.applied) * 100) : 0 },
                { label: 'Offers Obtained', value: analytics.funnel.offers, color: 'from-green-500 to-emerald-400', pct: analytics.funnel.interviewing > 0 ? Math.round((analytics.funnel.offers / analytics.funnel.interviewing) * 100) : 0 },
                { label: 'Rejected / Archived', value: analytics.funnel.rejected, color: 'from-red-500 to-rose-400', pct: 0 }
              ].map((item, idx) => (
                <div key={idx} className="flex flex-col gap-1 text-left">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-slate-400">{item.label}</span>
                    <span className="text-white font-mono font-bold">
                      {item.value} <span className="text-[10px] text-slate-500 font-normal">({item.pct > 0 ? `${item.pct}% conv` : '0%'})</span>
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${item.color} rounded-full transition-all duration-500`}
                      style={{ width: `${Math.min(100, Math.max(8, (item.value / Math.max(1, analytics.kpis.applicationsCount.current)) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Dynamic AI Insights & Observations Panel */}
        <section className="glass-card rounded-2xl p-6 mb-10 relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/[0.01] to-violet-500/[0.01] pointer-events-none" />
          <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
            <span>✨</span> AI Analytics Insights & Observations
          </h3>
          
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
            {analytics.insights.map((insight, idx) => (
              <li
                key={idx}
                className="glass rounded-xl p-4 border border-white/5 text-xs text-slate-300 leading-relaxed hover:border-cyan-500/20 hover:bg-cyan-500/[0.01] transition-all duration-200"
              >
                {insight}
              </li>
            ))}
          </ul>
        </section>

        {/* Productivity Analytics & Interview Analytics Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
          
          {/* Productivity Board */}
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-base font-semibold text-white mb-2">Productivity Intelligence</h3>
            <p className="text-xs text-slate-400 mb-6">Activity logs and task velocity metrics</p>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="glass rounded-xl p-4 text-left">
                <span className="text-[10px] text-slate-500 uppercase font-mono">Velocity</span>
                <div className="text-xl font-bold text-white font-mono mt-1">{analytics.productivity.applicationVelocity}</div>
                <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">applications / week</span>
              </div>
              <div className="glass rounded-xl p-4 text-left">
                <span className="text-[10px] text-slate-500 uppercase font-mono">Milestones</span>
                <div className="text-xl font-bold text-white font-mono mt-1">{analytics.productivity.completedMilestones}</div>
                <span className="text-[10px] text-slate-400 font-mono mt-0.5 block">total completed</span>
              </div>
            </div>

            {/* Weekly activity bars */}
            <div className="space-y-3">
              <span className="text-xs text-slate-400 block text-left">Application Velocity Log</span>
              <div className="flex justify-between items-end h-24 pt-4 border-b border-white/5 px-2">
                {analytics.productivity.weeklyActivity.map((w, idx) => {
                  const maxApps = Math.max(...analytics.productivity.weeklyActivity.map(x => x.count), 1);
                  const hPct = Math.round((w.count / maxApps) * 100);
                  return (
                    <div key={idx} className="flex flex-col items-center gap-2 w-12 group">
                      <div className="relative w-4 bg-gradient-to-t from-violet-600 to-cyan-500 rounded-t-sm transition-all duration-300" style={{ height: `${Math.max(10, hPct)}%` }}>
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-800 text-[8px] font-mono font-bold text-white px-1 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                          {w.count}
                        </div>
                      </div>
                      <span className="text-[8px] text-slate-500 font-mono font-bold">{w.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interview Stats Board */}
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-base font-semibold text-white mb-2">Interview Analytics</h3>
            <p className="text-xs text-slate-400 mb-6">Simulator outcomes and category performance</p>

            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="glass rounded-xl p-3 text-left">
                <span className="text-[9px] text-slate-500 uppercase font-mono">Sessions</span>
                <div className="text-lg font-bold text-white font-mono mt-1">{analytics.interviews.completed}</div>
              </div>
              <div className="glass rounded-xl p-3 text-left">
                <span className="text-[9px] text-slate-500 uppercase font-mono">Avg Score</span>
                <div className="text-lg font-bold text-cyan-400 font-mono mt-1">{analytics.interviews.averageScore}/100</div>
              </div>
              <div className="glass rounded-xl p-3 text-left">
                <span className="text-[9px] text-slate-500 uppercase font-mono">Pass Rate</span>
                <div className="text-lg font-bold text-violet-400 font-mono mt-1">{analytics.interviews.passRate}%</div>
              </div>
            </div>

            {/* Distribution metrics */}
            <div className="space-y-3">
              <span className="text-xs text-slate-400 block text-left">Distribution by Interview Domain</span>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Technical Core', count: analytics.interviews.types.technical },
                  { label: 'Behavioral Skills', count: analytics.interviews.types.behavioral },
                  { label: 'System Design', count: analytics.interviews.types.systemDesign },
                  { label: 'General / HR', count: analytics.interviews.types.general }
                ].map((item, idx) => (
                  <div key={idx} className="glass rounded-lg px-3 py-2 flex justify-between items-center text-xs">
                    <span className="text-slate-400">{item.label}</span>
                    <span className="font-bold text-white font-mono bg-white/5 px-2 py-0.5 rounded">
                      {item.count} <span className="text-[9px] text-slate-500 font-normal">runs</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Quick Navigation Footer */}
        <section className="border-t border-white/[0.06] pt-8 mt-12 text-left">
          <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-widest font-mono mb-4">
            System Subsystems
          </h4>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              { label: 'Dashboard', href: '/dashboard', icon: '💻' },
              { label: 'Resume Optimizer', href: '/resume/optimize', icon: '⚡' },
              { label: 'Career Roadmap', href: '/roadmap', icon: '🗺️' },
              { label: 'Applications', href: '/applications', icon: '📂' },
              { label: 'Interview Prep', href: '/interview', icon: '🎙️' },
              { label: 'AI Copilot', href: '/copilot', icon: '🛸' }
            ].map((space, idx) => (
              <Link
                key={idx}
                href={space.href}
                className="glass rounded-xl p-3 border border-white/5 flex flex-col items-center justify-center gap-2 hover:border-cyan-500/30 hover:bg-cyan-500/[0.01] transition-all duration-200 group no-min"
              >
                <span className="text-xl group-hover:scale-110 transition-transform duration-200">{space.icon}</span>
                <span className="text-[10px] font-semibold text-slate-400 group-hover:text-white transition-colors">{space.label}</span>
              </Link>
            ))}
          </div>
        </section>

      </main>
    </div>
  );
}
