'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Save, RotateCcw, AlertTriangle, Check, X, 
  FileText, Calendar, ArrowRight, ShieldCheck, History 
} from 'lucide-react';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Textarea from '@/components/ui/Textarea';
import Badge from '@/components/ui/Badge';

interface User {
  id: string;
  email?: string;
}

interface LatestAnalysis {
  user_id: string;
  resume_score: number;
  ats_score: number;
  created_at: string;
  resume_file_name: string | null;
}

interface OptimizeClientProps {
  user: User;
  latestAnalysis: LatestAnalysis | null;
}

interface ResumeSections {
  professional_summary: string;
  experience: string;
  projects: string;
  skills: string;
  education: string;
  certifications: string;
  achievements: string;
}

interface OptimizationResult {
  sectionName: string;
  original_content: string;
  optimized_content: string;
  current_score: number;
  improved_score: number;
  improvements: string[];
}

interface HistoryItem {
  id: string;
  section_name: string;
  original_content: string;
  optimized_content: string;
  current_score: number;
  improved_score: number;
  improvements: string[];
  created_at: string;
}

const sectionKeys = [
  'professional_summary',
  'experience',
  'projects',
  'skills',
  'education',
  'certifications',
  'achievements'
] as const;

type SectionKey = typeof sectionKeys[number];

const sectionLabels: Record<SectionKey, string> = {
  professional_summary: 'Professional Summary',
  experience: 'Work Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  certifications: 'Certifications',
  achievements: 'Achievements',
};

const sectionDescriptions: Record<SectionKey, string> = {
  professional_summary: 'A short overview of your professional qualifications, skills, and career goals.',
  experience: 'List your work experience chronologically, with responsibilities and impact metrics.',
  projects: 'Highlight personal or professional projects demonstrating key technical capabilities.',
  skills: 'List core technical competencies, libraries, languages, and professional skills.',
  education: 'Academic qualifications, university names, degrees, and graduation years.',
  certifications: 'Licenses, courses, certifications, and technical accreditations.',
  achievements: 'Key professional awards, publications, honors, and specific benchmarks reached.',
};

export default function OptimizeClient({ user, latestAnalysis }: OptimizeClientProps) {
  // Active Sections
  const [sections, setSections] = useState<ResumeSections>({
    professional_summary: '',
    experience: '',
    projects: '',
    skills: '',
    education: '',
    certifications: '',
    achievements: '',
  });

  const [activeTab, setActiveTab] = useState<SectionKey>('professional_summary');
  const [editorText, setEditorText] = useState('');
  
  // Loading & State variables
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<HistoryItem | null>(null);

  // Optimization Result State
  const [optResult, setOptResult] = useState<OptimizationResult | null>(null);

  // Status Alerts
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Dynamic header overview states
  const [resumeScore, setResumeScore] = useState(latestAnalysis?.resume_score || 0);
  const [atsScore, setAtsScore] = useState(latestAnalysis?.ats_score || 0);
  const [lastOptimizedDate, setLastOptimizedDate] = useState<string | null>(latestAnalysis?.created_at || null);
  const [optAccepted, setOptAccepted] = useState(false);

  // Fetch sections & history
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const secRes = await fetch('/api/resume/sections');
      const secData = await secRes.json();
      if (!secRes.ok) throw new Error(secData.error || 'Failed to load active sections.');
      
      const activeSections = secData.data;
      setSections(activeSections);
      setEditorText(activeSections[activeTab] || '');

      const histRes = await fetch('/api/resume/history');
      const histData = await histRes.json();
      if (histRes.ok) {
        setHistory(histData.data || []);
      }
    } catch (err: any) {
      console.error('Fetch error:', err);
      setError(err.message || 'An unexpected error occurred while loading your resume.');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Update editor text when activeTab changes
  useEffect(() => {
    setEditorText(sections[activeTab] || '');
    setOptResult(null); // Clear active suggestion
    setOptAccepted(false); // Reset accepted state
  }, [activeTab, sections]);

  // Save manual edits
  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = { ...sections, [activeTab]: editorText };
      const response = await fetch('/api/resume/sections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to save changes.');

      setSections(result.data);
      setSuccess('Changes saved successfully!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to save sections.');
    } finally {
      setSaving(false);
    }
  };

  // Run Gemini Optimization
  const handleOptimize = async () => {
    if (!editorText.trim()) {
      setError('Cannot optimize an empty section.');
      return;
    }

    setOptimizing(true);
    setError(null);
    setOptResult(null);
    setOptAccepted(false);

    try {
      const response = await fetch('/api/resume/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionName: sectionLabels[activeTab],
          content: editorText,
        }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Optimization failed.');

      setOptResult(result.data);
    } catch (err: any) {
      setError(err.message || 'Gemini Optimization service is temporarily unavailable.');
    } finally {
      setOptimizing(false);
    }
  };

  // Accept Optimization Result
  const handleAccept = async () => {
    if (!optResult) return;

    setSaving(true);
    setError(null);

    try {
      // 1. Log to optimization history
      const logResponse = await fetch('/api/resume/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionName: activeTab,
          originalContent: optResult.original_content,
          optimizedContent: optResult.optimized_content,
          currentScore: optResult.current_score,
          improvedScore: optResult.improved_score,
          improvements: optResult.improvements,
        }),
      });

      const logData = await logResponse.json();
      if (!logResponse.ok) throw new Error(logData.error || 'Failed to log optimization history.');

      // Add to local history timeline
      setHistory(prev => [logData.data, ...prev]);

      // 2. Update active sections table with the optimized content
      const updatedSections = { ...sections, [activeTab]: optResult.optimized_content };
      const updateResponse = await fetch('/api/resume/sections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSections),
      });

      const updateData = await updateResponse.json();
      if (!updateResponse.ok) throw new Error(updateData.error || 'Failed to update section text.');

      setSections(updateData.data);
      setEditorText(optResult.optimized_content);

      // 3. Dynamically update overall scores in client header to maintain parity
      const delta = optResult.improved_score - optResult.current_score;
      const baseResume = resumeScore;
      const baseAts = atsScore;
      const newResume = baseResume === 0 ? optResult.improved_score : Math.min(100, Math.max(0, baseResume + delta));
      const newAts = baseAts === 0 ? optResult.improved_score : Math.min(100, Math.max(0, baseAts + delta));

      setResumeScore(newResume);
      setAtsScore(newAts);
      setLastOptimizedDate(new Date().toISOString());

      // 4. Set accepted flag to keep panel visible with success state
      setOptAccepted(true);

      setSuccess('Optimization accepted and saved!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to apply optimization.');
    } finally {
      setSaving(false);
    }
  };

  // Restore History Version
  const handleRestore = async (item: HistoryItem) => {
    setSaving(true);
    setError(null);
    setSelectedHistoryItem(null);

    try {
      const updatedSections = { ...sections, [activeTab]: item.optimized_content };
      const response = await fetch('/api/resume/sections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSections),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to restore selected revision.');

      setSections(result.data);
      setEditorText(item.optimized_content);
      setSuccess('Section content successfully restored!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to restore history version.');
    } finally {
      setSaving(false);
    }
  };

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return 'N/A';
    }
  };

  // Filter history logs for current active section tab
  const activeSectionHistory = history.filter(h => h.section_name === activeTab);

  return (
    <div className="min-h-screen bg-space text-white relative py-12 px-4 sm:px-6 lg:px-8">
      {/* Cyber Grid Background */}
      <div className="fixed inset-0 cyber-grid-animated opacity-15 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,rgba(20,184,166,0.06),transparent)] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Navigation & Header */}
        <div className="flex items-center justify-between mb-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-teal-400 transition-colors no-min"
          >
            ← Back to Dashboard
          </Link>
          <div className="flex items-center gap-2 glass rounded-full px-3 py-1 border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
            <span className="text-[10px] text-slate-400 font-mono">RESUME OPTIMIZATION ENGINE</span>
          </div>
        </div>

        {/* Header Overview Banner */}
        <Card className="mb-8 border border-white/5 relative overflow-hidden" hudCorners>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
            
            {/* File info */}
            <div className="md:col-span-2">
              <span className="text-slate-400 text-xs font-mono tracking-wider uppercase">Active Resume Snapshot</span>
              <h1 className="text-xl font-bold font-display mt-1 flex items-center gap-2">
                <FileText className="w-5 h-5 text-teal-400" />
                {latestAnalysis?.resume_file_name || 'Generic Workspace Resume'}
              </h1>
              <p className="text-slate-500 text-xs mt-1.5 flex items-center gap-1.5 font-mono">
                <Calendar className="w-3.5 h-3.5 text-slate-500" />
                Last Sync / Optimized: {lastOptimizedDate ? formatDate(lastOptimizedDate) : 'Not optimized yet'}
              </p>
            </div>

            {/* Score 1 */}
            <div className="flex flex-col items-center justify-center py-2 px-4 bg-slate-950/40 border border-white/5 rounded-xl">
              <span className="text-slate-500 text-[10px] font-mono uppercase">Resume Quality Score</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-3xl font-black font-display text-teal-400">
                  {resumeScore}
                </span>
                <span className="text-slate-500 text-xs">/100</span>
              </div>
            </div>

            {/* Score 2 */}
            <div className="flex flex-col items-center justify-center py-2 px-4 bg-slate-950/40 border border-white/5 rounded-xl">
              <span className="text-slate-500 text-[10px] font-mono uppercase">Initial ATS Readiness</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-3xl font-black font-display text-indigo-400">
                  {atsScore}
                </span>
                <span className="text-slate-500 text-xs">/100</span>
              </div>
            </div>

          </div>
        </Card>

        {/* Global Alerts */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 p-4 rounded-xl border border-red-500/20 bg-red-500/10 text-red-300 text-xs flex items-center gap-3"
            >
              <AlertTriangle className="w-4.5 h-4.5 text-red-400 shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-300 text-xs flex items-center gap-3"
            >
              <Check className="w-4.5 h-4.5 text-emerald-400 shrink-0" />
              <span>{success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {loading ? (
          /* Initial Loading Skeleton */
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            <div className="lg:col-span-1 space-y-4">
              {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div key={i} className="h-14 w-full bg-slate-900/40 rounded-xl border border-white/5 animate-pulse" />
              ))}
            </div>
            <div className="lg:col-span-3 space-y-4">
              <div className="h-60 bg-slate-900/40 rounded-2xl border border-white/5 animate-pulse" />
            </div>
          </div>
        ) : (
          /* Main Workspace Content */
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
            
            {/* Sidebar Tab Selector */}
            <div className="lg:col-span-1 space-y-3">
              <div className="glass-card rounded-2xl p-4 border border-white/5">
                <span className="text-slate-500 text-[10px] font-mono tracking-widest uppercase block mb-3">Resume Sections</span>
                <div className="space-y-1.5">
                  {sectionKeys.map((key) => {
                    const isActive = activeTab === key;
                    const charCount = sections[key]?.length || 0;
                    
                    return (
                      <button
                        key={key}
                        onClick={() => {
                          setActiveTab(key);
                        }}
                        className={`w-full text-left p-3 rounded-xl border transition-all duration-200 flex flex-col gap-1 ${
                          isActive
                            ? 'bg-white/[0.04] border-teal-500/40 shadow-lg shadow-teal-500/5'
                            : 'bg-transparent border-white/5 hover:bg-white/[0.01] hover:border-white/10'
                        }`}
                      >
                        <span className={`text-xs font-bold ${isActive ? 'text-teal-300' : 'text-slate-300'}`}>
                          {sectionLabels[key]}
                        </span>
                        <div className="flex justify-between items-center w-full">
                          <span className="text-[10px] text-slate-500 font-mono">
                            {charCount} characters
                          </span>
                          {history.some(h => h.section_name === key) && (
                            <Badge variant="cyan" className="scale-75 origin-right">Optimized</Badge>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* History revision module */}
              <div className="glass-card rounded-2xl p-4 border border-white/5">
                <div className="flex items-center gap-1.5 mb-3">
                  <History className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-slate-500 text-[10px] font-mono tracking-widest uppercase">Revision History</span>
                </div>
                {activeSectionHistory.length === 0 ? (
                  <p className="text-[10px] text-slate-600 italic">No revisions logged for this section.</p>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {activeSectionHistory.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => setSelectedHistoryItem(item)}
                        className="w-full text-left p-2 rounded-lg border border-white/5 bg-slate-950/20 hover:border-white/10 hover:bg-slate-950/40 transition-all duration-150 flex justify-between items-center"
                      >
                        <div className="flex flex-col">
                          <span className="text-[10px] text-slate-400 font-medium">{formatDate(item.created_at)}</span>
                          <span className="text-[9px] text-slate-500 font-mono">
                            Score delta: {item.current_score} → {item.improved_score}
                          </span>
                        </div>
                        <Badge variant="cyan" className="scale-90">Restore</Badge>
                      </button>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* Editor Workspace Panel */}
            <div className="lg:col-span-3 grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
              
              {/* Left Side: Editor */}
              <Card className="flex flex-col relative h-[560px] border border-white/5 justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4">
                    <div>
                      <h2 className="text-sm font-bold text-teal-300">
                        Edit {sectionLabels[activeTab]}
                      </h2>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {sectionDescriptions[activeTab]}
                      </p>
                    </div>
                  </div>

                  <Textarea
                    value={editorText}
                    onChange={(e) => setEditorText(e.target.value)}
                    placeholder={`Type or paste your ${sectionLabels[activeTab].toLowerCase()} content here...`}
                    className="h-[360px] focus:bg-slate-900/40 font-mono text-xs leading-relaxed"
                  />
                </div>

                <div className="flex justify-between gap-3 pt-4 border-t border-white/5">
                  <Button
                    variant="secondary"
                    onClick={handleSave}
                    disabled={saving || optimizing}
                    className="w-1/2 text-xs py-2 rounded-xl"
                  >
                    <Save className="w-3.5 h-3.5 mr-1.5" />
                    Save Draft
                  </Button>
                  
                  <Button
                    variant="primary"
                    onClick={handleOptimize}
                    disabled={saving || optimizing}
                    className="w-1/2 text-xs py-2 rounded-xl font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-md shadow-teal-500/10 flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Optimize with AI
                  </Button>
                </div>
              </Card>

              {/* Right Side: AI Panel */}
              <Card className="h-[560px] border border-white/5 flex flex-col justify-between relative overflow-hidden">
                <div className="h-full flex flex-col justify-between">
                  <div className="border-b border-white/5 pb-3 mb-4">
                    <h2 className="text-sm font-bold text-indigo-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-400" />
                      Gemini Optimizer Assistant
                    </h2>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      ATS matching enhancement & fact-based wording refinement.
                    </p>
                  </div>

                  {/* Body display conditional */}
                  <div className="flex-grow overflow-y-auto pr-1">
                    {optimizing ? (
                      /* Optimizing Scanner State */
                      <div className="h-full flex flex-col items-center justify-center gap-4 py-16">
                        <div className="relative w-14 h-14">
                          <svg className="w-full h-full animate-spin text-teal-400" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          <Sparkles className="absolute inset-0 m-auto w-5 h-5 text-indigo-400 animate-pulse" />
                        </div>
                        <h3 className="text-xs font-bold text-slate-200">Reformatting text...</h3>
                        <p className="text-[10px] text-slate-500 text-center max-w-[200px] font-mono leading-relaxed">
                          Checking grammar, keyword density & metrics structure
                        </p>
                      </div>
                    ) : optResult ? (
                      /* Display AI Results comparison */
                      <div className="space-y-4">
                        
                        {/* Score delta grid */}
                        <div className="grid grid-cols-2 gap-3">
                          <div className="p-3 bg-slate-950/40 rounded-xl border border-white/5 flex flex-col items-center justify-center">
                            <span className="text-[9px] text-slate-500 uppercase font-mono">Original Score</span>
                            <span className="text-lg font-black text-slate-400 mt-1">{optResult.current_score}</span>
                          </div>
                          <div className="p-3 bg-teal-500/5 rounded-xl border border-teal-500/20 flex flex-col items-center justify-center relative overflow-hidden">
                            <span className="text-[9px] text-teal-400 uppercase font-mono flex items-center gap-1">
                              Optimized Score
                            </span>
                            <span className="text-lg font-black text-teal-300 mt-1">{optResult.improved_score}</span>
                            <span className="absolute top-1 right-2 text-[8px] font-bold font-mono text-teal-400">
                              +{optResult.improved_score - optResult.current_score} pts
                            </span>
                          </div>
                        </div>

                        {/* Change logs bullet list */}
                        <div className="p-3.5 bg-slate-950/40 rounded-xl border border-white/5">
                          <span className="text-[10px] text-slate-400 font-bold block mb-2">Key Improvements Made:</span>
                          <ul className="space-y-1.5">
                            {optResult.improvements.map((improvement, index) => (
                              <li key={index} className="text-[10px] text-slate-300 flex items-start gap-1.5 leading-relaxed">
                                <span className="text-teal-400 font-bold shrink-0 mt-0.5">•</span>
                                <span>{improvement}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* rewritten block */}
                        <div>
                          <span className="text-[10px] text-slate-400 font-bold block mb-1.5">Rewritten Draft:</span>
                          <div className="p-4 bg-teal-950/15 border border-teal-500/10 rounded-xl max-h-[160px] overflow-y-auto text-xs leading-relaxed font-mono text-slate-200">
                            {optResult.optimized_content}
                          </div>
                        </div>

                      </div>
                    ) : (
                      /* Idle Empty state */
                      <div className="h-full flex flex-col items-center justify-center gap-3 py-16 text-center">
                        <div className="w-10 h-10 rounded-full bg-white/[0.02] border border-white/5 flex items-center justify-center text-slate-500">
                          🤖
                        </div>
                        <div>
                          <h3 className="text-xs font-bold text-slate-300">No Optimization Draft Loaded</h3>
                          <p className="text-[10px] text-slate-500 max-w-[220px] mx-auto mt-1 leading-relaxed">
                            Click &quot;Optimize with AI&quot; in the editor panel to trigger Gemini keyword suggestions.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions footer */}
                  {optResult && !optimizing && (
                    <div className="flex justify-between gap-3 pt-4 border-t border-white/5">
                      {optAccepted ? (
                        <div className="w-full flex items-center justify-between gap-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-2.5">
                          <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1.5 font-mono">
                            <ShieldCheck className="w-4 h-4 text-emerald-400" />
                            OPTIMIZATION APPLIED SUCCESSFULLY
                          </span>
                          <button
                            onClick={() => {
                              setOptResult(null);
                              setOptAccepted(false);
                            }}
                            className="text-[10px] font-bold text-slate-400 hover:text-white transition-colors uppercase font-mono"
                          >
                            Dismiss
                          </button>
                        </div>
                      ) : (
                        <>
                          <Button
                            variant="secondary"
                            onClick={() => setOptResult(null)}
                            disabled={saving}
                            className="w-1/3 text-xs py-2 rounded-xl border-red-500/20 hover:bg-red-500/5 hover:border-red-500/30 text-red-300"
                          >
                            <X className="w-3.5 h-3.5 mr-1" />
                            Reject
                          </Button>
                          
                          <Button
                            variant="secondary"
                            onClick={handleOptimize}
                            disabled={saving}
                            className="w-1/3 text-xs py-2 rounded-xl"
                          >
                            <RotateCcw className="w-3.5 h-3.5 mr-1" />
                            Retry
                          </Button>
                          
                          <Button
                            variant="primary"
                            onClick={handleAccept}
                            disabled={saving}
                            className="w-1/3 text-xs py-2 rounded-xl font-bold bg-teal-500 hover:bg-teal-400 text-slate-950 flex items-center justify-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Accept
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </Card>

            </div>

          </div>
        )}

      </div>

      {/* History Restoration Confirmation Modal Dialog */}
      <AnimatePresence>
        {selectedHistoryItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-white/10 rounded-2xl p-6 max-w-lg w-full shadow-2xl relative overflow-hidden"
            >
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-br" />

              <h3 className="text-sm font-bold text-teal-300 flex items-center gap-2 mb-2">
                <History className="w-4 h-4" />
                Restore Section Revision
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                You are about to restore a previously saved revision from {formatDate(selectedHistoryItem.created_at)}. This will overwrite the current draft.
              </p>

              <div className="p-3.5 bg-slate-950/50 border border-white/5 rounded-xl max-h-[180px] overflow-y-auto mb-5 text-[11px] leading-relaxed font-mono text-slate-300">
                {selectedHistoryItem.optimized_content}
              </div>

              <div className="flex justify-end gap-3">
                <Button
                  variant="secondary"
                  onClick={() => setSelectedHistoryItem(null)}
                  className="text-xs px-4 py-2 rounded-lg"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={() => handleRestore(selectedHistoryItem)}
                  className="text-xs px-4 py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold"
                >
                  Restore Version
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
