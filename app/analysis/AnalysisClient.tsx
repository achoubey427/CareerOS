'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';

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

interface AnalysisClientProps {
  analysis: ResumeAnalysis;
}

/**
 * AnalysisClient — futuristic ATS analysis report page.
 * Displays overall resume rating, ATS alignment score, strengths, weaknesses,
 * critical missing skill tags, and actionable suggestions.
 */
export default function AnalysisClient({ analysis: initialAnalysis }: AnalysisClientProps) {
  const router = useRouter();
  const supabase = createClient();

  const [analysis, setAnalysis] = useState<ResumeAnalysis>(initialAnalysis);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzingStep, setAnalyzingStep] = useState('');
  const [optimizing, setOptimizing] = useState(false);
  const [optimizingStep, setOptimizingStep] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Trigger analysis handler (shares logic with Profile page)
  const handleAnalyze = useCallback(async () => {
    setAnalyzing(true);
    setError(null);

    // 1. Text extraction step
    setAnalyzingStep('[1/3] Extracting Resume');
    
    // Briefly delay step updates for visual feedback
    await new Promise((r) => setTimeout(r, 1000));
    setAnalyzingStep('[2/3] AI Analysis');
    
    await new Promise((r) => setTimeout(r, 1000));
    setAnalyzingStep('[3/3] Generating Report');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to complete resume analysis.');
      }

      // Re-fetch the updated analysis record from database
      const { data: updatedAnalysis, error: fetchErr } = await supabase
        .from('resume_analysis')
        .select('*')
        .eq('user_id', analysis.user_id)
        .single();

      if (fetchErr || !updatedAnalysis) {
        throw new Error(fetchErr?.message || 'Failed to load updated analysis results.');
      }

      setAnalysis(updatedAnalysis);
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'An unexpected analysis error occurred.');
    } finally {
      setAnalyzing(false);
      setAnalyzingStep('');
    }
  }, [analysis.user_id, supabase, router]);

  const handleOptimize = useCallback(async () => {
    setOptimizing(true);
    setError(null);

    setOptimizingStep('[1/3] Reading Analysis Data');
    await new Promise((r) => setTimeout(r, 1000));

    setOptimizingStep('[2/3] Generating ATS Optimized Version');
    await new Promise((r) => setTimeout(r, 1000));

    setOptimizingStep('[3/3] Compiling Report');

    try {
      const response = await fetch('/api/optimize-resume', {
        method: 'POST',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to complete resume optimization.');
      }

      router.push('/optimized-resume');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'An unexpected optimization error occurred.');
    } finally {
      setOptimizing(false);
      setOptimizingStep('');
    }
  }, [router]);

  const hasReport = analysis.analysis_status === 'completed' && analysis.resume_score !== null;

  return (
    <div className="min-h-screen bg-space text-white relative py-12 px-4 sm:px-6 lg:px-8">
      {/* Cyber Grid Background */}
      <div className="fixed inset-0 cyber-grid-animated opacity-15 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,rgba(139,92,246,0.06),transparent)] pointer-events-none" />

      <div className="max-w-5xl mx-auto relative z-10">
        
        {/* Navigation & Header */}
        <div className="flex items-center justify-between mb-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-cyan-400 transition-colors no-min"
          >
            ← Back to dashboard
          </Link>
          <div className="flex items-center gap-2 glass rounded-full px-3 py-1 border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
            <span className="text-[10px] text-slate-400 font-mono">AI AUDIT TERMINAL</span>
          </div>
        </div>

        {/* Loading / Processing Overlay */}
        <AnimatePresence>
          {analyzing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-space/80 backdrop-blur-md z-50 flex flex-col items-center justify-center gap-4"
            >
              <svg className="w-12 h-12 animate-spin text-violet-500 mb-2" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <h2 className="text-xl font-bold font-display text-white">System Processing</h2>
              <p className="text-sm font-mono text-cyan-400 animate-pulse">{analyzingStep}</p>
            </motion.div>
          )}
          {optimizing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-space/85 backdrop-blur-md z-50 flex flex-col items-center justify-center gap-4"
            >
              <svg className="w-12 h-12 animate-spin text-cyan-500 mb-2" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <h2 className="text-xl font-bold font-display text-white">Resume Optimization Active</h2>
              <p className="text-sm font-mono text-violet-400 animate-pulse">{optimizingStep}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Failed / Error HUD Card */}
        {((analysis.analysis_status === 'failed' || error) && !analyzing) && (
          <div className="glass-card rounded-2xl p-6 border border-red-500/20 bg-red-500/[0.02] mb-8 relative overflow-hidden">
            <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(239,68,68,0.5)' }} />
            <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(239,68,68,0.5)' }} />
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400 flex-shrink-0 text-xl">
                  ⚠️
                </div>
                <div>
                  <h3 className="font-bold text-white mb-1 text-lg">AI Analysis Failure</h3>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    {error || 'The last analysis execution failed. This could be due to a parsing timeout, malformed resume text, or network interruptions.'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleAnalyze}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 text-sm font-semibold text-white transition-all duration-300 flex-shrink-0 no-min"
              >
                Retry Analysis
              </button>
            </div>
          </div>
        )}

        {/* Main Content (completed state) */}
        {hasReport && (
          <div className="space-y-8">
            
            {/* HUD Header & Scores Dashboard */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Report Metadata */}
              <div className="lg:col-span-1 glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <div className="hud-corner hud-corner-tl" />
                <div className="hud-corner hud-corner-br" />
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-violet-500/10 border border-violet-500/30 text-[10px] text-violet-400 font-mono mb-4 uppercase">
                    COMPLETED REPORT
                  </div>
                  <h2 className="text-xl font-bold font-display text-white mb-2">Resume Audit</h2>
                  <p className="text-xs text-slate-400 leading-relaxed mb-6">
                    Audit compiled via GPT-5-mini. Real-time checklist evaluates compatibility, keyword density, omissions, and styling benchmarks.
                  </p>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono border-t border-white/5 pt-3">
                    <span className="text-slate-500">AUDIT TIME:</span>
                    <span className="text-slate-300">
                      {analysis.analyzed_at ? new Date(analysis.analyzed_at).toLocaleString() : 'N/A'}
                    </span>
                  </div>
                  <button
                    onClick={handleAnalyze}
                    className="w-full py-3.5 rounded-xl font-semibold text-xs text-white border border-white/10 hover:border-violet-500/30 hover:text-violet-300 transition-all duration-300 no-min relative overflow-hidden"
                    style={{ background: 'rgba(255,255,255,0.02)' }}
                  >
                    Re-Analyze Resume
                  </button>
                  <button
                    onClick={handleOptimize}
                    disabled={optimizing}
                    className="w-full py-3.5 rounded-xl font-bold text-xs text-white transition-all duration-300 no-min relative overflow-hidden flex items-center justify-center gap-2 border border-cyan-500/30 shadow-lg shadow-cyan-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
                    }}
                  >
                    <span>✨</span>
                    <span>Generate Optimized Resume</span>
                  </button>
                </div>
              </div>

              {/* Score ring 1: General Score */}
              <div className="lg:col-span-1 glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col items-center justify-center text-center" style={{ borderColor: 'rgba(34,211,238,0.15)' }}>
                <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(34,211,238,0.4)' }} />
                <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(34,211,238,0.4)' }} />
                <span className="text-[10px] text-cyan-400 font-mono tracking-widest uppercase mb-4">Resume Quality Index</span>
                
                <div className="relative w-36 h-36 flex items-center justify-center mb-4">
                  {/* Outer circle */}
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,0.03)" strokeWidth="8" fill="transparent" />
                    <motion.circle
                      cx="50"
                      cy="50"
                      r="44"
                      stroke="#06b6d4"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray="276"
                      initial={{ strokeDashoffset: 276 }}
                      animate={{ strokeDashoffset: 276 - (276 * (analysis.resume_score ?? 0)) / 100 }}
                      transition={{ duration: 1.2, ease: 'easeOut' }}
                    />
                  </svg>
                  {/* Inside Score text */}
                  <div className="absolute flex flex-col items-center">
                    <span className="text-3xl font-extrabold font-mono text-cyan-400">
                      {analysis.resume_score}
                    </span>
                    <span className="text-[10px] text-slate-500 uppercase tracking-widest">/ 100</span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 max-w-[200px]">
                  Measures overall writing quality, action verbs, formatting, and structural metrics.
                </p>
              </div>

              {/* Score ring 2: ATS Score */}
              <div className="lg:col-span-1 glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col items-center justify-center text-center" style={{ borderColor: 'rgba(167,139,250,0.15)' }}>
                <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(167,139,250,0.4)' }} />
                <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(167,139,250,0.4)' }} />
                <span className="text-[10px] text-violet-400 font-mono tracking-widest uppercase mb-4">ATS Compatibility</span>

                <div className="relative w-36 h-36 flex items-center justify-center mb-4">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,0.03)" strokeWidth="8" fill="transparent" />
                    <motion.circle
                      cx="50"
                      cy="50"
                      r="44"
                      stroke="#8b5cf6"
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray="276"
                      initial={{ strokeDashoffset: 276 }}
                      animate={{ strokeDashoffset: 276 - (276 * (analysis.ats_score ?? 0)) / 100 }}
                      transition={{ duration: 1.2, ease: 'easeOut', delay: 0.2 }}
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-3xl font-extrabold font-mono text-violet-400">
                      {analysis.ats_score}
                    </span>
                    <span className="text-[10px] text-slate-500 uppercase tracking-widest">/ 100</span>
                  </div>
                </div>
                <p className="text-xs text-slate-400 max-w-[200px]">
                  Estimates search scanner friendliness, keyword depth, and core role matches.
                </p>
              </div>

            </div>

            {/* Assessment grids */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Strengths */}
              <div className="glass-card rounded-2xl p-6 relative overflow-hidden" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <div className="hud-corner hud-corner-tl" />
                <div className="hud-corner hud-corner-br" />
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400" /> Key Strengths
                </h3>
                <ul className="space-y-3.5">
                  {analysis.strengths.map((str, idx) => (
                    <li key={idx} className="text-sm text-slate-300 flex items-start gap-3">
                      <span className="text-green-400 mt-0.5">✓</span>
                      <span>{str}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Weaknesses */}
              <div className="glass-card rounded-2xl p-6 relative overflow-hidden" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <div className="hud-corner hud-corner-tl" />
                <div className="hud-corner hud-corner-br" />
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Areas of Improvement
                </h3>
                <ul className="space-y-3.5">
                  {analysis.weaknesses.map((weak, idx) => (
                    <li key={idx} className="text-sm text-slate-300 flex items-start gap-3">
                      <span className="text-amber-400 mt-0.5">⚠️</span>
                      <span>{weak}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Missing Skills (Pill badges) */}
              <div className="glass-card rounded-2xl p-6 relative overflow-hidden md:col-span-2" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <div className="hud-corner hud-corner-tl" />
                <div className="hud-corner hud-corner-br" />
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400" /> Critical Omitted Skills
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  These crucial skills were omitted or weakly referenced relative to your background. Consider adding context or project references:
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {analysis.missing_skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-semibold font-mono border border-red-500/20 bg-red-500/5 text-red-300 shadow-lg shadow-red-500/5 hover:border-red-500/40 transition-all duration-300"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* AI Action Plan */}
              <div className="glass-card rounded-2xl p-6 relative overflow-hidden md:col-span-2" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <div className="hud-corner hud-corner-tl" />
                <div className="hud-corner hud-corner-br" />
                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-violet-400" /> Action Plan & Suggestions
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {analysis.suggestions.map((sug, idx) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.02] hover:border-violet-500/20 transition-all duration-300 flex items-start gap-3.5 group"
                    >
                      <div className="w-6 h-6 rounded-full bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-xs font-mono font-bold text-violet-400 flex-shrink-0 group-hover:bg-violet-500/20 transition-colors">
                        {idx + 1}
                      </div>
                      <span className="text-sm text-slate-300 leading-relaxed">{sug}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        )}

      </div>
    </div>
  );
}
