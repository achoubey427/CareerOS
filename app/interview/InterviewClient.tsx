'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Play, Calendar, Award, Sparkles, Code, 
  Building2, Clock, Target, ChevronRight, AlertCircle, RefreshCw,
  Cpu, CheckSquare, MessageSquare, BookOpen, ShieldAlert, AwardIcon
} from 'lucide-react';
import type { InterviewSession } from '@/types/interview';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import Badge from '@/components/ui/Badge';

interface InterviewClientProps {
  initialSessions: InterviewSession[];
  activeRoadmap: any;
  resumeAnalysis: any;
}

export default function InterviewClient({ initialSessions, activeRoadmap, resumeAnalysis }: InterviewClientProps) {
  const router = useRouter();
  const [sessions, setSessions] = useState<InterviewSession[]>(initialSessions);
  
  // New session form state
  const [interviewType, setInterviewType] = useState<'technical' | 'behavioral' | 'system_design' | 'general'>('technical');
  const [targetRole, setTargetRole] = useState(activeRoadmap?.target_role || 'Software Engineer');
  const [difficulty, setDifficulty] = useState<'junior' | 'mid' | 'senior' | 'lead'>('mid');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [companyName, setCompanyName] = useState('');
  const [programmingLanguage, setProgrammingLanguage] = useState('');
  const [jdSnapshot, setJdSnapshot] = useState('');
  
  // Roadmap link states
  const [selectedMilestone, setSelectedMilestone] = useState<string>('');
  
  // Loading & UI States
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  // Active evaluation modal state (to review completed session cards)
  const [activeReviewSession, setActiveReviewSession] = useState<InterviewSession | null>(null);
  const [reviewQuestions, setReviewQuestions] = useState<any[]>([]);
  const [loadingReview, setLoadingReview] = useState(false);

  // Extract roadmap milestones if available
  const roadmapPhases = activeRoadmap?.roadmap_json?.phases || [];
  const milestones = roadmapPhases.flatMap((p: any) => 
    (p.milestones || []).map((m: any) => ({
      id: m.id,
      title: m.title,
      phaseId: p.id,
      phaseTitle: p.title
    }))
  );
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const milestoneId = params.get('milestone_id');
    const role = params.get('role');
    const company = params.get('company');
    const diff = params.get('difficulty');
    const focus = params.get('focus');

    if (milestoneId) {
      setSelectedMilestone(milestoneId);
    }
    if (role) {
      setTargetRole(role);
    }
    if (company) {
      setCompanyName(company);
    }
    if (diff && ['junior', 'mid', 'senior', 'lead'].includes(diff)) {
      setDifficulty(diff as any);
    }
    if (focus && ['technical', 'behavioral', 'system_design', 'general'].includes(focus)) {
      setInterviewType(focus as any);
    }
  }, []);
  const handleStartSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    setLoadingStep('Constructing interview parameters...');
    await new Promise((r) => setTimeout(r, 600));
    
    setLoadingStep('Injecting resume profile details...');
    await new Promise((r) => setTimeout(r, 600));

    setLoadingStep('Synthesizing target job context...');
    await new Promise((r) => setTimeout(r, 600));
    
    setLoadingStep('Running Gemini AI Engine...');
    await new Promise((r) => setTimeout(r, 700));

    try {
      let phaseId = null;
      let milestoneId = null;
      if (selectedMilestone) {
        const ms = milestones.find((m: any) => m.id === selectedMilestone);
        if (ms) {
          milestoneId = ms.id;
          phaseId = ms.phaseId;
        }
      }

      const response = await fetch('/api/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interview_type: interviewType,
          target_role: targetRole,
          difficulty,
          duration_minutes: durationMinutes,
          company_name: companyName || undefined,
          programming_language: programmingLanguage || undefined,
          roadmap_id: activeRoadmap?.id || undefined,
          phase_id: phaseId || undefined,
          milestone_id: milestoneId || undefined,
          job_description_snapshot: jdSnapshot || undefined
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create mock interview session.');
      }

      router.push(`/interview/session?id=${result.session.id}`);
    } catch (err: any) {
      console.error('Create Session Error:', err);
      setError(err.message || 'An unexpected error occurred.');
      setLoading(false);
      setLoadingStep('');
    }
  };

  const handleViewSessionReview = async (session: InterviewSession) => {
    setActiveReviewSession(session);
    setLoadingReview(true);
    setReviewQuestions([]);
    
    try {
      const response = await fetch(`/api/interview?id=${session.id}`);
      if (response.ok) {
        const data = await response.json();
        setReviewQuestions(data.questions || []);
      } else {
        console.error('Failed to fetch session questions');
      }
    } catch (err) {
      console.error('Failed to load review details', err);
    } finally {
      setLoadingReview(false);
    }
  };

  const getDifficultyBadge = (diff: string) => {
    const styles: Record<string, string> = {
      junior: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      mid: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
      senior: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
      lead: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
    };
    return (
      <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded border tracking-wider ${styles[diff] || 'bg-slate-800 text-slate-400'}`}>
        {diff}
      </span>
    );
  };

  const getTypeDetails = (type: string) => {
    switch (type) {
      case 'technical': 
        return { 
          icon: <Code className="w-5 h-5 text-cyan-400" />, 
          label: 'Technical Prep', 
          desc: 'Coding, debugging, languages, and core concepts.',
          glow: 'group-hover:border-cyan-500/35 border-cyan-500/15'
        };
      case 'behavioral': 
        return { 
          icon: <MessageSquare className="w-5 h-5 text-violet-400" />, 
          label: 'Behavioral / HR', 
          desc: 'Situational prompts, soft skills, STAR method storytelling.',
          glow: 'group-hover:border-violet-500/35 border-violet-500/15'
        };
      case 'system_design': 
        return { 
          icon: <Cpu className="w-5 h-5 text-amber-400" />, 
          label: 'System Design', 
          desc: 'High-level scale structures, databases, and microservices.',
          glow: 'group-hover:border-amber-500/35 border-amber-500/15'
        };
      default: 
        return { 
          icon: <Sparkles className="w-5 h-5 text-pink-400" />, 
          label: 'General Mock', 
          desc: 'A mixed panel assessment auditing overall fit.',
          glow: 'group-hover:border-pink-500/35 border-pink-500/15'
        };
    }
  };

  return (
    <div className="min-h-screen bg-space text-white relative">
      {/* Animated grid backgrounds */}
      <div className="fixed inset-0 cyber-grid-animated opacity-10 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(99,102,241,0.06),transparent)] pointer-events-none" />

      {/* Main page shell */}
      <div className="max-w-7xl mx-auto px-6 py-10 relative z-10">
        
        {/* Back Link */}
        <Link 
          href="/dashboard" 
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-cyan-400 transition-colors duration-200 mb-8 group no-min"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span>Return to Dashboard</span>
        </Link>

        {/* Hero Section */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-12 border-b border-white/[0.04] pb-8">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="bg-gradient-to-r from-cyan-500/20 to-violet-500/20 border border-cyan-500/30 px-3 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-cyan-400 select-none">
                🗣️ COACH PANEL ACTIVE
              </span>
              <span className="font-mono text-[9px] text-slate-500 tracking-widest">SYS_OS: v4.2.interviews</span>
            </div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight">
              AI Interview <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">Coach</span>
            </h1>
            <p className="text-slate-400 text-sm mt-2 max-w-2xl leading-relaxed">
              Step into high-fidelity mock interview sessions. Receive constructive critiques, category sub-scores, and roadmap alignment guides instantly.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-900/50 border border-white/5 p-4 rounded-2xl">
            <div className="text-center px-4 border-r border-white/10">
              <div className="text-xs text-slate-500 uppercase tracking-widest font-mono">Simulations</div>
              <div className="text-xl font-bold text-white mt-1">{sessions.length}</div>
            </div>
            <div className="text-center px-4">
              <div className="text-xs text-slate-500 uppercase tracking-widest font-mono">Avg Score</div>
              <div className="text-xl font-bold text-gradient-cyan mt-1">
                {sessions.filter(s => s.status === 'completed').length > 0 
                  ? Math.round(sessions.filter(s => s.status === 'completed').reduce((sum, s) => sum + (s.overall_score || 0), 0) / sessions.filter(s => s.status === 'completed').length)
                  : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Setup session Column */}
          <div className="lg:col-span-6 space-y-6">
            
            <div className="glass-card rounded-2xl p-6 border-white/[0.04] relative overflow-hidden">
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-br" />
              
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                <Play className="w-3.5 h-3.5 text-cyan-400" />
                <span>Configure Mock Session</span>
              </h2>

              <form onSubmit={handleStartSession} className="space-y-6">
                
                {/* Select Type Card Grid */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Interview Focus</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(['technical', 'behavioral', 'system_design', 'general'] as const).map((type) => {
                      const details = getTypeDetails(type);
                      const isSelected = interviewType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setInterviewType(type)}
                          className={`group text-left p-4 rounded-xl border transition-all duration-200 w-full flex flex-col items-start gap-2 relative overflow-hidden no-min ${
                            isSelected 
                              ? 'border-cyan-500/40 bg-cyan-500/5 shadow-md shadow-cyan-950/20' 
                              : 'border-white/5 bg-slate-950/30 hover:border-white/10 hover:bg-slate-900/10'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <div className="p-2 rounded-lg bg-slate-900 border border-white/5">
                              {details.icon}
                            </div>
                            {isSelected && (
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                            )}
                          </div>
                          <div className="text-xs font-bold text-white mt-1 group-hover:text-cyan-300 transition-colors">
                            {details.label}
                          </div>
                          <div className="text-[10px] text-slate-500 leading-normal line-clamp-2">
                            {details.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Target Role input card */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="target_role" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Target Role</label>
                    <Input
                      id="target_role"
                      type="text"
                      required
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      placeholder="e.g. Full Stack Developer"
                      icon={<Target className="w-4 h-4" />}
                    />
                  </div>

                  <div>
                    <label htmlFor="milestone" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Roadmap Integration (Opt)</label>
                    <Select
                      id="milestone"
                      value={selectedMilestone}
                      onChange={(e) => setSelectedMilestone(e.target.value)}
                    >
                      <option value="">Do not link roadmap milestone</option>
                      {milestones.map((m: any) => (
                        <option key={m.id} value={m.id}>
                          [{m.phaseTitle.split(':')[0]}] {m.title}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                {/* Optional Company & Language */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="company" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Target Company (Opt)</label>
                    <Input
                      id="company"
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="e.g. Stripe, OpenAI"
                      icon={<Building2 className="w-4 h-4" />}
                    />
                  </div>

                  <div>
                    <label htmlFor="language" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Stack / Language (Opt)</label>
                    <Input
                      id="language"
                      type="text"
                      value={programmingLanguage}
                      onChange={(e) => setProgrammingLanguage(e.target.value)}
                      placeholder="e.g. Go, Rust, React"
                      icon={<Code className="w-4 h-4" />}
                    />
                  </div>
                </div>

                {/* Difficulty selector tabs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Target Level</label>
                    <div className="grid grid-cols-4 gap-1 p-1 bg-slate-950/60 border border-white/5 rounded-xl" role="group" aria-label="Difficulty Level">
                      {(['junior', 'mid', 'senior', 'lead'] as const).map((level) => {
                        const isActive = difficulty === level;
                        return (
                          <button
                            key={level}
                            type="button"
                            onClick={() => setDifficulty(level)}
                            className={`py-1.5 text-[10px] font-bold font-mono uppercase rounded-lg transition-colors no-min ${
                              isActive 
                                ? 'bg-cyan-500 text-slate-950' 
                                : 'text-slate-400 hover:text-white hover:bg-slate-900/40'
                            }`}
                          >
                            {level}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Duration selector tabs */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Interview Length</label>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-slate-950/60 border border-white/5 rounded-xl" role="group" aria-label="Interview Duration">
                      {([
                        { val: 15, label: '15 Min' },
                        { val: 30, label: '30 Min' },
                        { val: 65, label: '60 Min' }
                      ] as const).map((len) => {
                        const isActive = durationMinutes === len.val;
                        return (
                          <button
                            key={len.val}
                            type="button"
                            onClick={() => setDurationMinutes(len.val)}
                            className={`py-1.5 text-[10px] font-bold font-mono uppercase rounded-lg transition-colors no-min ${
                              isActive 
                                ? 'bg-cyan-500 text-slate-950' 
                                : 'text-slate-400 hover:text-white hover:bg-slate-900/40'
                            }`}
                          >
                            {len.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Job Description Textarea */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="jd" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Target Job Description (Opt)</label>
                    <span className="text-[9px] text-slate-500 font-mono font-medium">Auto-aligns questions to JD keywords</span>
                  </div>
                  <Textarea
                    id="jd"
                    value={jdSnapshot}
                    onChange={(e) => setJdSnapshot(e.target.value)}
                    placeholder="Paste job description text here to validate your capability against actual criteria..."
                    rows={4}
                  />
                </div>

                {/* Action button */}
                <Button
                  type="submit"
                  variant="gradient"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2.5"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Generating practice environment...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Synthesize Practice Environment</span>
                    </>
                  )}
                </Button>
              </form>

              {/* Loader telemetry */}
              <AnimatePresence>
                {loading && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="mt-4 p-4 rounded-xl border border-cyan-500/20 bg-cyan-500/5 flex items-center gap-3 relative overflow-hidden"
                  >
                    <div className="absolute top-0 left-0 bottom-0 bg-cyan-500/10 animate-pulse w-full pointer-events-none" />
                    <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin flex-shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                        <span>COACH TELEMETRY PIPELINE</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5 tracking-wider">{loadingStep}</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Error box */}
              {error && (
                <div className="mt-4 p-4 rounded-xl border border-red-500/20 bg-red-500/5 flex items-start gap-3">
                  <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-red-400">Simulation Generation Failed</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{error}</div>
                  </div>
                </div>
              )}
            </div>

            {/* Resume tailormade prompt tips */}
            {resumeAnalysis && (
              <div className="glass-card rounded-2xl p-5 border-white/[0.04] relative">
                <div className="flex gap-4">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-lg flex-shrink-0 select-none">
                    💡
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Resume Profile Context Enabled</h3>
                    <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed font-sans">
                      Our system automatically feeds your experience checkpoints and skillSuggestions from your active resume score audit (Audit Score: <span className="text-cyan-400 font-semibold">{resumeAnalysis.resume_score}/100</span>) to deliver highly personalized questions.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Past Sessions (History) Column */}
          <div className="lg:col-span-6 space-y-6">
            
            <div className="glass-card rounded-2xl p-6 border-white/[0.04] relative overflow-hidden">
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-br" />

              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-violet-400" />
                  <span>Simulation Practice Log</span>
                </h2>
                {sessions.length > 0 && (
                  <Link 
                    href="/interview/history"
                    className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 transition-colors uppercase tracking-widest font-mono no-min"
                  >
                    View Full History →
                  </Link>
                )}
              </div>

              {sessions.length === 0 ? (
                <div className="text-center py-16 border border-dashed border-white/5 rounded-2xl bg-slate-950/20">
                  <div className="text-4xl mb-4 select-none">🗣️</div>
                  <h3 className="text-sm font-semibold text-slate-400">No Simulation practice Logs found</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
                    Set up your target role parameters on the left card to generate your first mock practice workspace.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {sessions.map((s) => {
                    const dateStr = s.created_at ? new Date(s.created_at).toLocaleDateString(undefined, { 
                      month: 'short', day: 'numeric', year: 'numeric' 
                    }) : 'Unknown Date';
                    
                    const isCompleted = s.status === 'completed';
                    const isInProgress = s.status === 'in_progress' || s.status === 'pending';
                    const details = getTypeDetails(s.interview_type);

                    return (
                      <motion.div 
                        key={s.id} 
                        whileHover={{ scale: 1.01, y: -1 }}
                        className="glass-card rounded-xl p-5 border border-white/5 hover:border-white/10 hover:bg-slate-900/5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative group"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="p-1 rounded bg-slate-900 border border-white/5 flex-shrink-0">
                              {details.icon}
                            </div>
                            <span className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors uppercase tracking-wider">
                              {s.interview_type.replace('_', ' ')}
                            </span>
                            {getDifficultyBadge(s.difficulty)}
                          </div>
                          
                          <div className="text-xs text-slate-400 font-sans pl-1">
                            Role: <span className="text-slate-200 font-medium">{s.target_role}</span>
                            {s.company_name && <span> at <span className="text-slate-200 font-medium">{s.company_name}</span></span>}
                          </div>

                          <div className="flex items-center gap-4 text-[10px] text-slate-500 font-mono pl-1">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-slate-600" />
                              {dateStr}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-slate-600" />
                              {isCompleted ? `${s.actual_duration_minutes}m duration` : `${s.answered_questions}/${s.total_questions} answered`}
                            </span>
                          </div>
                        </div>

                        {/* Status/Score indicator */}
                        <div className="flex items-center gap-3.5 self-start sm:self-center">
                          {isCompleted ? (
                            <div className="text-right">
                              <div className="text-lg font-bold text-gradient-cyan flex items-center justify-end gap-1 font-mono">
                                <Award className="w-4 h-4 text-cyan-400" />
                                <span>{s.overall_score}</span>
                                <span className="text-[10px] text-slate-500 font-normal font-sans">/100</span>
                              </div>
                              <button 
                                onClick={() => handleViewSessionReview(s)}
                                className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 transition-colors mt-1 inline-flex items-center gap-0.5 uppercase tracking-wider"
                              >
                                <span>Review Insights</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : isInProgress ? (
                            <div className="text-right">
                              <span className="text-[9px] font-mono font-bold uppercase px-2.5 py-0.5 rounded border border-yellow-500/20 bg-yellow-500/10 text-yellow-400 animate-pulse tracking-widest">
                                Active
                              </span>
                              <div className="mt-2.5">
                                <Link 
                                  href={`/interview/session?id=${s.id}`}
                                  className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 uppercase tracking-widest font-mono"
                                >
                                  Resume session
                                </Link>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded border border-slate-700 bg-slate-800 text-slate-400 tracking-wider">
                              {s.status}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Review Modal popup */}
      <AnimatePresence>
        {activeReviewSession && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveReviewSession(null)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
            />
            
            {/* Modal Box */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              className="relative w-full max-w-4xl max-h-[85vh] overflow-y-auto bg-slate-900 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl relative z-10 space-y-6 scrollbar-thin"
            >
              {/* Top info */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-5 gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <AwardIcon className="w-5 h-5 text-cyan-400" />
                    <h3 className="text-xl font-bold font-display text-white">Evaluation Insights Board</h3>
                  </div>
                  <div className="text-xs text-slate-400 mt-1.5 flex flex-wrap items-center gap-3">
                    <span className="capitalize">{activeReviewSession.interview_type.replace('_', ' ')} Practice</span>
                    <span>•</span>
                    <span>Role: {activeReviewSession.target_role}</span>
                    <span>•</span>
                    <span className="capitalize font-mono font-bold text-slate-300">Level: {activeReviewSession.difficulty}</span>
                  </div>
                </div>
                <button 
                  onClick={() => setActiveReviewSession(null)}
                  className="px-4 py-2 rounded-xl border border-white/5 bg-slate-800 hover:bg-slate-700 transition-colors text-xs font-bold text-slate-300 uppercase tracking-widest"
                >
                  Close Board
                </button>
              </div>

              {/* Scoring grid */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
                {[
                  { label: 'Overall', val: activeReviewSession.overall_score, color: 'text-cyan-400', glow: 'shadow-cyan-950/20' },
                  { label: 'Technical', val: activeReviewSession.technical_score, color: 'text-cyan-400', glow: 'shadow-cyan-950/20' },
                  { label: 'Communication', val: activeReviewSession.communication_score, color: 'text-violet-400', glow: 'shadow-violet-950/20' },
                  { label: 'Confidence', val: activeReviewSession.confidence_score, color: 'text-amber-400', glow: 'shadow-amber-950/20' },
                  { label: 'Problem Solve', val: activeReviewSession.problem_solving_score, color: 'text-pink-400', glow: 'shadow-pink-950/20' },
                ].map((s) => (
                  <div key={s.label} className="glass-card rounded-xl p-4.5 text-center border-white/[0.04] shadow-md relative overflow-hidden">
                    <div className="text-slate-500 text-[10px] font-mono tracking-widest uppercase mb-1.5">{s.label}</div>
                    <div className={`text-xl font-bold font-mono ${s.color}`}>{s.val}/100</div>
                  </div>
                ))}
              </div>

              {/* Strengths & Weaknesses row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Strengths */}
                <div className="p-5 rounded-xl border border-emerald-500/10 bg-emerald-500/[0.02]">
                  <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest mb-3.5 flex items-center gap-2">
                    <CheckSquare className="w-4 h-4" />
                    <span>Key Strengths</span>
                  </h4>
                  <ul className="space-y-2.5 text-xs text-slate-300">
                    {(activeReviewSession.strengths || []).map((s, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-emerald-500">✓</span>
                        <span className="leading-relaxed">{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Weak skills */}
                <div className="p-5 rounded-xl border border-red-500/10 bg-red-500/[0.02]">
                  <h4 className="text-xs font-bold text-red-400 uppercase tracking-widest mb-3.5 flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4" />
                    <span>Skills requiring Prep</span>
                  </h4>
                  <ul className="space-y-2.5 text-xs text-slate-300">
                    {(activeReviewSession.weak_skills || []).map((s, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="text-red-500">✦</span>
                        <span className="leading-relaxed">{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Session summary text */}
              <div className="glass-card rounded-xl p-6 border-white/[0.04] space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Coach Debrief Summary</span>
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed font-sans">{activeReviewSession.feedback}</p>
              </div>

              {/* Questions list */}
              <div className="space-y-4 pt-2">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5 text-violet-400" />
                  <span>Question Breakdown</span>
                </h4>
                
                {loadingReview ? (
                  <div className="text-center py-8">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-cyan-400" />
                    <span className="text-xs text-slate-500 mt-2 block font-mono">Loading questions data...</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {reviewQuestions.map((q) => (
                      <div key={q.id} className="p-5 rounded-xl border border-white/5 bg-slate-950/30 space-y-4">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-mono text-slate-500">QUESTION #{q.order_index + 1}</span>
                              <span className="text-slate-800">•</span>
                              <span className="text-[9px] font-mono uppercase bg-slate-900 border border-white/5 px-2 py-0.5 rounded text-slate-400">{q.question_type}</span>
                            </div>
                            <h5 className="text-sm font-semibold text-slate-200 mt-2 leading-relaxed">{q.question_text}</h5>
                          </div>
                          {q.score !== null && (
                            <span className="text-xs font-bold font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-3 py-1 rounded-lg flex-shrink-0">
                              {q.score}/100
                            </span>
                          )}
                        </div>

                        {q.user_answer ? (
                          <div className="text-xs bg-slate-950/80 border border-white/5 p-4 rounded-xl text-slate-300 font-mono leading-relaxed whitespace-pre-wrap">
                            <span className="text-slate-500 block text-[9px] uppercase font-bold mb-2 tracking-wider">Candidate Answer:</span>
                            {q.user_answer}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500 italic pl-1">No answer submitted.</div>
                        )}

                        {q.feedback && (
                          <div className="text-xs text-slate-400 pl-4 border-l-2 border-cyan-500/30 space-y-1">
                            <span className="font-bold text-slate-300 block text-[9px] uppercase tracking-wider">Coach Evaluation:</span>
                            <p className="leading-relaxed font-sans">{q.feedback}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
