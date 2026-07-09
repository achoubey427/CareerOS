'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Search, Calendar, Award, Sparkles, Code, 
  Building2, Clock, ChevronRight, AlertCircle, RefreshCw, 
  Cpu, CheckSquare, MessageSquare, BookOpen, ShieldAlert, 
  TrendingUp, BarChart3, HelpCircle, Info
} from 'lucide-react';
import type { InterviewSession, InterviewQuestion } from '@/types/interview';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';

interface InterviewHistoryClientProps {
  initialSessions: InterviewSession[];
}

export default function InterviewHistoryClient({ initialSessions }: InterviewHistoryClientProps) {
  const [sessions] = useState<InterviewSession[]>(initialSessions);
  
  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterDifficulty, setFilterDifficulty] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('newest');

  // Selected Session for Full Report Modal
  const [selectedSession, setSelectedSession] = useState<InterviewSession | null>(null);
  const [modalQuestions, setModalQuestions] = useState<InterviewQuestion[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Score Count-up & recommendation reveal states for the Modal
  const [modalAnimatedScore, setModalAnimatedScore] = useState(0);
  const [showModalRecommendation, setShowModalRecommendation] = useState(false);

  // Keyboard accessibility: Close modal on Esc press
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedSession(null);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Score count-up animator inside modal
  useEffect(() => {
    if (selectedSession && !loadingQuestions && selectedSession.overall_score !== null) {
      let start = 0;
      const end = selectedSession.overall_score;
      if (end === 0) {
        setModalAnimatedScore(0);
        setShowModalRecommendation(true);
        return;
      }
      setShowModalRecommendation(false);
      const duration = 800; // Fast 800ms animation
      const stepTime = Math.max(10, Math.floor(duration / end));
      const timer = setInterval(() => {
        start += 1;
        setModalAnimatedScore(start);
        if (start >= end) {
          clearInterval(timer);
          setShowModalRecommendation(true);
        }
      }, stepTime);
      return () => clearInterval(timer);
    } else {
      setModalAnimatedScore(0);
      setShowModalRecommendation(false);
    }
  }, [selectedSession, loadingQuestions]);

  // Stats calculation
  const stats = useMemo(() => {
    const completed = sessions.filter(s => s.status === 'completed');
    const totalCount = sessions.length;
    const completedCount = completed.length;
    
    let sumScore = 0;
    let maxScore = 0;
    completed.forEach(s => {
      const score = s.overall_score || 0;
      sumScore += score;
      if (score > maxScore) maxScore = score;
    });

    const avgScore = completedCount > 0 ? Math.round(sumScore / completedCount) : 0;
    const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return {
      totalCount,
      completedCount,
      avgScore,
      maxScore,
      completionRate
    };
  }, [sessions]);

  // Filtered & Sorted Sessions
  const filteredSessions = useMemo(() => {
    return sessions
      .filter(s => {
        const matchesSearch = 
          s.target_role.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (s.company_name && s.company_name.toLowerCase().includes(searchTerm.toLowerCase()));
        
        const matchesType = filterType === 'all' || s.interview_type === filterType;
        const matchesDifficulty = filterDifficulty === 'all' || s.difficulty === filterDifficulty;
        const matchesStatus = filterStatus === 'all' || s.status === filterStatus;

        return matchesSearch && matchesType && matchesDifficulty && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        if (sortBy === 'oldest') {
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        }
        if (sortBy === 'score_high') {
          return (b.overall_score || 0) - (a.overall_score || 0);
        }
        if (sortBy === 'score_low') {
          return (a.overall_score || 0) - (b.overall_score || 0);
        }
        if (sortBy === 'duration') {
          return (b.actual_duration_minutes || 0) - (a.actual_duration_minutes || 0);
        }
        return 0;
      });
  }, [sessions, searchTerm, filterType, filterDifficulty, filterStatus, sortBy]);

  // Open Full Report Modal
  const handleOpenReport = async (session: InterviewSession) => {
    setSelectedSession(session);
    setLoadingQuestions(true);
    setModalError(null);
    setModalQuestions([]);

    try {
      const response = await fetch(`/api/interview/session/${session.id}`);
      if (!response.ok) {
        throw new Error('Failed to fetch session questions details.');
      }
      const data = await response.json();
      setModalQuestions(data.questions || []);
    } catch (err: any) {
      console.error('Error fetching questions:', err);
      setModalError(err.message || 'Error occurred while loading questions details.');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const getDifficultyColor = (diff: string) => {
    const styles: Record<string, string> = {
      junior: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      mid: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
      senior: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
      lead: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
    };
    return styles[diff] || 'bg-slate-800 text-slate-400 border-slate-700';
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'technical': return <Code className="w-4 h-4 text-cyan-400" />;
      case 'behavioral': return <MessageSquare className="w-4 h-4 text-violet-400" />;
      case 'system_design': return <Cpu className="w-4 h-4 text-amber-400" />;
      default: return <Sparkles className="w-4 h-4 text-pink-400" />;
    }
  };

  // Detailed Modal Analytics
  const modalAnalytics = useMemo(() => {
    if (!selectedSession || modalQuestions.length === 0) return null;

    const answered = modalQuestions.filter(q => q.user_answer !== null);
    const scoredQuestions = answered.filter(q => q.score !== null);
    
    // Average response length (words)
    let totalWords = 0;
    answered.forEach(q => {
      totalWords += q.user_answer ? q.user_answer.trim().split(/\s+/).length : 0;
    });
    const avgResponseLength = answered.length > 0 ? Math.round(totalWords / answered.length) : 0;

    // Best and Worst Answered Questions (with tie detection)
    let bestQLabel = 'N/A';
    let worstQLabel = 'N/A';
    const allScores = scoredQuestions.map(q => q.score || 0);
    const uniqueScores = Array.from(new Set(allScores));

    if (scoredQuestions.length > 0) {
      if (uniqueScores.length === 1) {
        bestQLabel = 'Tie across all questions';
        worstQLabel = 'Tie across all questions';
      } else {
        const maxScore = Math.max(...allScores);
        const minScore = Math.min(...allScores);
        
        const bestQs = scoredQuestions.filter(q => (q.score || 0) === maxScore);
        const worstQs = scoredQuestions.filter(q => (q.score || 0) === minScore);
        
        if (bestQs.length === 1) {
          bestQLabel = `Q#${bestQs[0].order_index + 1}: ${bestQs[0].question_type}`;
        } else {
          bestQLabel = `${bestQs.map(q => `Q${q.order_index + 1}`).join(', ')} (Tie)`;
        }
        
        if (worstQs.length === 1) {
          worstQLabel = `Q#${worstQs[0].order_index + 1}: ${worstQs[0].question_type}`;
        } else {
          worstQLabel = `${worstQs.map(q => `Q${q.order_index + 1}`).join(', ')} (Tie)`;
        }
      }
    }

    // Average response time
    const totalDuration = selectedSession.actual_duration_minutes || 0;
    const avgResponseTime = answered.length > 0 ? Math.round((totalDuration * 60) / answered.length) : 0;

    // Category comparison breakdown
    const categoryScores: Record<string, { sum: number; count: number }> = {};
    scoredQuestions.forEach(q => {
      const cat = q.question_type || 'general';
      if (!categoryScores[cat]) categoryScores[cat] = { sum: 0, count: 0 };
      categoryScores[cat].sum += q.score || 0;
      categoryScores[cat].count += 1;
    });

    const categories = Object.keys(categoryScores).map(cat => ({
      name: cat,
      avg: Math.round(categoryScores[cat].sum / categoryScores[cat].count)
    }));

    // Hiring Recommendation Label
    let recommendation = 'No Recommendation';
    let recommendationColor = 'text-slate-400 border-slate-500/20 bg-slate-950/20';
    const score = selectedSession.overall_score || 0;

    if (selectedSession.status === 'completed') {
      if (score >= 85) {
        recommendation = 'Strong Hire';
        recommendationColor = 'text-emerald-400 border-emerald-500/30 bg-emerald-950/30';
      } else if (score >= 70) {
        recommendation = 'Hire';
        recommendationColor = 'text-cyan-400 border-cyan-500/30 bg-cyan-950/30';
      } else if (score >= 50) {
        recommendation = 'Borderline';
        recommendationColor = 'text-amber-400 border-amber-500/30 bg-amber-950/30';
      } else {
        recommendation = 'No Hire';
        recommendationColor = 'text-red-400 border-red-500/30 bg-red-950/30';
      }
    }

    return {
      avgResponseLength,
      avgResponseTime,
      bestQLabel,
      worstQLabel,
      categories,
      recommendation,
      recommendationColor,
      isFlatTimeline: uniqueScores.length <= 1
    };
  }, [selectedSession, modalQuestions]);

  return (
    <div className="min-h-screen bg-space text-white relative">
      <div className="fixed inset-0 cyber-grid-animated opacity-10 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(99,102,241,0.06),transparent)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 py-10 relative z-10 space-y-8">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.04] pb-6">
          <div>
            <Link 
              href="/interview" 
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-cyan-400 transition-colors mb-4 group no-min"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              <span>Back to Simulator</span>
            </Link>
            <h1 className="font-display font-bold text-3xl text-white tracking-tight">
              Simulation <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">History Log</span>
            </h1>
            <p className="text-slate-400 text-sm mt-1 leading-relaxed">
              Browse, search, filter and audit all your active and completed mock coaching prep environments.
            </p>
          </div>
        </div>

        {/* Stats dashboard */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="glass-card rounded-xl p-4.5 border-white/[0.04]">
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Total Mock Sessions</div>
            <div className="text-2xl font-bold font-mono text-white mt-1.5">{stats.totalCount}</div>
          </div>
          <div className="glass-card rounded-xl p-4.5 border-white/[0.04]">
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Completed</div>
            <div className="text-2xl font-bold font-mono text-white mt-1.5">{stats.completedCount}</div>
          </div>
          <div className="glass-card rounded-xl p-4.5 border-white/[0.04]">
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Average Score</div>
            <div className="text-2xl font-bold font-mono text-cyan-400 mt-1.5">
              {stats.avgScore > 0 ? `${stats.avgScore}/100` : '—'}
            </div>
          </div>
          <div className="glass-card rounded-xl p-4.5 border-white/[0.04]">
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Personal Best</div>
            <div className="text-2xl font-bold font-mono text-violet-400 mt-1.5">
              {stats.maxScore > 0 ? `${stats.maxScore}/100` : '—'}
            </div>
          </div>
          <div className="glass-card rounded-xl p-4.5 border-white/[0.04] col-span-2 md:col-span-1">
            <div className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Completion Rate</div>
            <div className="text-2xl font-bold font-mono text-white mt-1.5">{stats.completionRate}%</div>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="glass-card rounded-2xl p-5 border-white/[0.04] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            
            {/* Search Input */}
            <div className="md:col-span-4 relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                placeholder="Search target role or company..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-10 w-full"
              />
            </div>

            {/* Filters */}
            <div className="md:col-span-2">
              <Select value={filterType} onChange={e => setFilterType(e.target.value)}>
                <option value="all">All Types</option>
                <option value="technical">Technical</option>
                <option value="behavioral">Behavioral</option>
                <option value="system_design">System Design</option>
                <option value="general">General</option>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select value={filterDifficulty} onChange={e => setFilterDifficulty(e.target.value)}>
                <option value="all">All Levels</option>
                <option value="junior">Junior</option>
                <option value="mid">Mid</option>
                <option value="senior">Senior</option>
                <option value="lead">Lead</option>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="in_progress">Active</option>
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select value={sortBy} onChange={e => setSortBy(e.target.value)}>
                <option value="newest">Sort: Newest</option>
                <option value="oldest">Sort: Oldest</option>
                <option value="score_high">Sort: High Score</option>
                <option value="score_low">Sort: Low Score</option>
                <option value="duration">Sort: Duration</option>
              </Select>
            </div>

          </div>
        </div>

        {/* History List */}
        {filteredSessions.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-white/5 rounded-2xl bg-slate-950/20">
            <div className="text-4xl mb-4 select-none">🗣️</div>
            <h3 className="text-sm font-semibold text-slate-400">No mock sessions match your query</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
              Try adjusting your search criteria, clearing filters, or start a new practice environment.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredSessions.map(s => {
              const dateStr = s.created_at ? new Date(s.created_at).toLocaleDateString(undefined, { 
                month: 'short', day: 'numeric', year: 'numeric' 
              }) : 'Unknown Date';
              
              const isCompleted = s.status === 'completed';

              return (
                <motion.div
                  key={s.id}
                  whileHover={{ scale: 1.005, y: -1 }}
                  className="glass-card rounded-xl p-5 border-white/[0.04] hover:border-white/10 hover:bg-slate-900/5 transition-all flex flex-col justify-between gap-4 group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="p-1 rounded bg-slate-950 border border-white/5 flex-shrink-0">
                          {getTypeIcon(s.interview_type)}
                        </div>
                        <span className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors uppercase tracking-wider">
                          {s.interview_type.replace('_', ' ')}
                        </span>
                        <span className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded border tracking-wider ${getDifficultyColor(s.difficulty)}`}>
                          {s.difficulty}
                        </span>
                      </div>
                      
                      <div className="text-sm font-bold text-slate-100 font-display">
                        {s.target_role}
                        {s.company_name && <span className="text-slate-400 font-normal"> at {s.company_name}</span>}
                      </div>

                      <div className="flex items-center gap-4 text-[10px] text-slate-500 font-mono">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {dateStr}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {isCompleted ? `${s.actual_duration_minutes || 0}m duration` : `${s.answered_questions}/${s.total_questions} answered`}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      {isCompleted ? (
                        <div className="text-lg font-bold text-gradient-cyan flex items-center justify-end gap-1 font-mono">
                          <Award className="w-4 h-4 text-cyan-400" />
                          <span>{s.overall_score}</span>
                          <span className="text-[10px] text-slate-500 font-normal font-sans">/100</span>
                        </div>
                      ) : (
                        <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded border border-yellow-500/20 bg-yellow-500/10 text-yellow-400 animate-pulse tracking-widest">
                          Active
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="border-t border-white/[0.03] pt-3 flex items-center justify-between">
                    <span className="text-[9px] font-mono text-slate-500 uppercase font-mono">ID: MOCK-{s.id.slice(0,8).toUpperCase()}</span>
                    {isCompleted ? (
                      <button
                        onClick={() => handleOpenReport(s)}
                        className="text-xs font-bold text-cyan-400 hover:text-cyan-300 transition-colors inline-flex items-center gap-1 uppercase tracking-wider no-min"
                      >
                        <span>Audit Performance</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <Link
                        href={`/interview/session?id=${s.id}`}
                        className="text-xs font-bold text-yellow-400 hover:text-yellow-300 transition-colors inline-flex items-center gap-1 uppercase tracking-wider no-min"
                      >
                        <span>Resume Workspace</span>
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

      </div>

      {/* FULL REPORT MODAL */}
      <AnimatePresence>
        {selectedSession && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedSession(null)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-md"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-slate-900 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl relative z-10 space-y-8 scrollbar-thin"
            >
              
              {/* Modal Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-white/10 pb-5 gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Award className="w-5 h-5 text-cyan-400" />
                    <h3 className="text-xl font-bold font-display text-white">Simulation Audit Report</h3>
                  </div>
                  <div className="text-xs text-slate-400 mt-1.5 flex flex-wrap items-center gap-3">
                    <span className="capitalize">{selectedSession.interview_type.replace('_', ' ')} Practice</span>
                    <span>•</span>
                    <span>Role: {selectedSession.target_role}</span>
                    <span>•</span>
                    <span className="capitalize font-mono font-bold text-slate-300">Level: {selectedSession.difficulty}</span>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedSession(null)}
                  className="px-4 py-2 rounded-xl border border-white/5 bg-slate-800 hover:bg-slate-700 transition-colors text-xs font-bold text-slate-300 uppercase tracking-widest"
                >
                  Close Report
                </button>
              </div>

              {loadingQuestions ? (
                /* Consistent Glassmorphic Skeleton Shimmer Loader for Loading Modal State */
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  <div className="md:col-span-4 bg-slate-950/30 border border-white/5 rounded-2xl p-6 h-[220px] animate-pulse flex flex-col justify-between">
                    <div className="h-3 bg-white/10 rounded w-1/2" />
                    <div className="w-24 h-24 rounded-full border-4 border-white/5 border-t-cyan-500/30 animate-spin mx-auto" />
                    <div className="h-3 bg-white/10 rounded w-2/3 mx-auto" />
                  </div>
                  <div className="md:col-span-4 bg-slate-950/30 border border-white/5 rounded-2xl p-6 h-[220px] animate-pulse flex flex-col justify-between">
                    <div className="h-3 bg-white/10 rounded w-1/2" />
                    <div className="h-20 bg-white/5 rounded w-full" />
                    <div className="h-3 bg-white/10 rounded w-1/3" />
                  </div>
                  <div className="md:col-span-4 bg-slate-950/30 border border-white/5 rounded-2xl p-6 h-[220px] animate-pulse space-y-4">
                    <div className="h-3 bg-white/10 rounded w-1/2" />
                    <div className="h-2.5 bg-white/5 rounded w-full" />
                    <div className="h-2.5 bg-white/5 rounded w-full animate-pulse" />
                    <div className="h-2.5 bg-white/5 rounded w-full" />
                    <div className="h-2.5 bg-white/5 rounded w-full animate-pulse" />
                  </div>
                </div>
              ) : modalError ? (
                <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/5 flex items-start gap-3">
                  <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-red-400">Failed to load report details</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{modalError}</div>
                  </div>
                </div>
              ) : (
                <div className="space-y-8">
                  
                  {/* Core Scoring Layout */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
                    
                    {/* Overall Score Circle */}
                    <div className="md:col-span-4 glass-card rounded-2xl p-5 text-center flex flex-col items-center justify-center relative overflow-hidden">
                      <div className="hud-corner hud-corner-tl" />
                      <div className="hud-corner hud-corner-br" />
                      
                      <div className="text-slate-500 text-[10px] font-mono tracking-widest uppercase mb-4">Overall Score</div>
                      
                      <div className="relative w-32 h-32 flex items-center justify-center">
                        <svg className="absolute w-full h-full -rotate-90" viewBox="0 0 100 100">
                          <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,0.03)" strokeWidth="6" fill="transparent" />
                          <motion.circle 
                            cx="50" cy="50" r="44" 
                            stroke="url(#cyanIndigoGradModal)" strokeWidth="6" fill="transparent" 
                            strokeLinecap="round"
                            strokeDasharray="276.4"
                            initial={{ strokeDashoffset: 276.4 }}
                            animate={{ strokeDashoffset: 276.4 - (276.4 * modalAnimatedScore) / 100 }}
                            transition={{ duration: 0.1 }}
                          />
                          <defs>
                            <linearGradient id="cyanIndigoGradModal" x1="1" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#06b6d4" />
                              <stop offset="100%" stopColor="#6366f1" />
                            </linearGradient>
                          </defs>
                        </svg>
                        
                        <div className="text-center">
                          <div className="text-3xl font-extrabold font-mono text-white tracking-tight">{modalAnimatedScore}</div>
                          <div className="text-[10px] text-slate-500 font-mono tracking-wider mt-0.5">/100</div>
                        </div>
                      </div>

                      <AnimatePresence>
                        {showModalRecommendation && modalAnalytics && (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className={`mt-4 px-3 py-1 rounded-full border text-[10px] font-mono uppercase tracking-wider font-bold ${modalAnalytics.recommendationColor}`}
                          >
                            {modalAnalytics.recommendation}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* SVG Radar Chart (with active framer-motion smooth animation vertices) */}
                    <div className="md:col-span-4 glass-card rounded-2xl p-5 text-center flex flex-col items-center justify-center relative overflow-hidden">
                      <div className="text-slate-500 text-[10px] font-mono tracking-widest uppercase mb-3">Skill Radar Dimensions</div>
                      
                      <svg className="w-full h-full max-h-[140px] mx-auto" viewBox="0 0 200 200">
                        <defs>
                          <linearGradient id="polyGradModal" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.6" />
                            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.3" />
                          </linearGradient>
                        </defs>

                        <polygon points="100,20 180,100 100,180 20,100" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                        <polygon points="100,40 160,100 100,160 40,100" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                        <polygon points="100,60 140,100 100,140 60,100" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />

                        <line x1="100" y1="20" x2="100" y2="180" stroke="rgba(255,255,255,0.08)" strokeDasharray="3" />
                        <line x1="20" y1="100" x2="180" y2="100" stroke="rgba(255,255,255,0.08)" strokeDasharray="3" />

                        {(() => {
                          const t = 100 - (Math.max(5, selectedSession.technical_score || 0) * 0.75);
                          const c = 100 + (Math.max(5, selectedSession.communication_score || 0) * 0.75);
                          const f = 100 + (Math.max(5, selectedSession.confidence_score || 0) * 0.75);
                          const p = 100 - (Math.max(5, selectedSession.problem_solving_score || 0) * 0.75);
                          return (
                            <>
                              <motion.polygon 
                                initial={{ points: "100,100 100,100 100,100 100,100" }}
                                animate={{ points: `100,${t} ${c},100 100,${f} ${p},100` }}
                                transition={{ duration: 1.2, ease: "easeOut" }}
                                fill="url(#polyGradModal)" 
                                stroke="#06b6d4" 
                                strokeWidth="1.5" 
                              />
                              <motion.circle cx="100" cy="100" r="3" fill="#06b6d4" animate={{ cy: t }} transition={{ duration: 1.2, ease: "easeOut" }} />
                              <motion.circle cx="100" cy="100" r="3" fill="#06b6d4" animate={{ cx: c }} transition={{ duration: 1.2, ease: "easeOut" }} />
                              <motion.circle cx="100" cy="100" r="3" fill="#06b6d4" animate={{ cy: f }} transition={{ duration: 1.2, ease: "easeOut" }} />
                              <motion.circle cx="100" cy="100" r="3" fill="#06b6d4" animate={{ cx: p }} transition={{ duration: 1.2, ease: "easeOut" }} />
                            </>
                          );
                        })()}

                        <text x="100" y="14" textAnchor="middle" className="text-[8px] font-mono fill-slate-500 uppercase tracking-widest font-bold">TECH</text>
                        <text x="186" y="103" textAnchor="start" className="text-[8px] font-mono fill-slate-500 uppercase tracking-widest font-bold">COMM</text>
                        <text x="100" y="192" textAnchor="middle" className="text-[8px] font-mono fill-slate-500 uppercase tracking-widest font-bold">CONF</text>
                        <text x="14" y="103" textAnchor="end" className="text-[8px] font-mono fill-slate-500 uppercase tracking-widest font-bold">SOLV</text>
                      </svg>
                    </div>

                    {/* Sub-score progress bars */}
                    <div className="md:col-span-4 glass-card rounded-2xl p-5 flex flex-col justify-between gap-3.5 relative">
                      <div className="text-slate-500 text-[10px] font-mono tracking-widest uppercase mb-1">Performance Matrix</div>
                      
                      <div className="space-y-3">
                        {[
                          { label: 'Technical Rating', val: selectedSession.technical_score, gradient: 'from-cyan-500 to-cyan-400' },
                          { label: 'Communication Rating', val: selectedSession.communication_score, gradient: 'from-violet-500 to-indigo-400' },
                          { label: 'Confidence Rating', val: selectedSession.confidence_score, gradient: 'from-amber-500 to-amber-400' },
                          { label: 'Problem Solving Rating', val: selectedSession.problem_solving_score, gradient: 'from-pink-500 to-pink-400' },
                        ].map((item) => (
                          <div key={item.label} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-medium text-slate-400">{item.label}</span>
                              <span className="font-bold font-mono text-slate-200">{item.val}</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden relative">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${item.val}%` }}
                                transition={{ duration: 1, ease: 'easeOut' }}
                                className={`h-full bg-gradient-to-r ${item.gradient} rounded-full`}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Visual Charts: Performance Timeline & Category Comparison */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Performance Timeline SVG Chart (with ties and drawing animation handled) */}
                    <div className="glass-card rounded-xl p-5 border-white/[0.04] space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-cyan-400" />
                          <span>Performance Timeline</span>
                        </h4>
                        <span className="text-[9px] font-mono text-slate-500">SCORE PER QUESTION</span>
                      </div>
                      
                      <div className="h-[140px] flex items-end justify-center relative">
                        {modalAnalytics && modalAnalytics.isFlatTimeline ? (
                          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                            <span className="text-xs font-mono text-slate-500 font-bold uppercase tracking-wider">
                              No significant score variation
                            </span>
                          </div>
                        ) : null}

                        <svg className="w-full h-full" viewBox="0 0 300 120" preserveAspectRatio="none">
                          <defs>
                            <linearGradient id="timelineAreaGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.25" />
                              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
                            </linearGradient>
                          </defs>

                          {/* Grid Lines */}
                          <line x1="0" y1="30" x2="300" y2="30" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                          <line x1="0" y1="60" x2="300" y2="60" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                          <line x1="0" y1="90" x2="300" y2="90" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />

                          {/* Score Line and Area */}
                          {(() => {
                            const validQs = modalQuestions.filter(q => q.score !== null);
                            if (validQs.length === 0) return null;
                            
                            const points = validQs.map((q, idx) => {
                              const x = idx * (300 / Math.max(1, validQs.length - 1));
                              const y = 110 - ((q.score || 0) * 0.9);
                              return { x, y, score: q.score };
                            });

                            const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                            const areaPath = `${linePath} L ${points[points.length-1].x} 115 L ${points[0].x} 115 Z`;

                            return (
                              <>
                                <path d={areaPath} fill="url(#timelineAreaGrad)" />
                                <motion.path 
                                  d={linePath} 
                                  fill="none" 
                                  stroke="#06b6d4" 
                                  strokeWidth="2" 
                                  strokeLinecap="round"
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ duration: 1.5, ease: "easeInOut" }}
                                />
                                {points.map((p, i) => (
                                  <g key={i}>
                                    <motion.circle 
                                      cx={p.x} cy={p.y} r="4" 
                                      fill="#020817" stroke="#06b6d4" strokeWidth="2" 
                                      initial={{ scale: 0 }}
                                      animate={{ scale: 1 }}
                                      transition={{ delay: i * 0.15 + 0.5, duration: 0.3 }}
                                    />
                                    <motion.text 
                                      x={p.x} y={p.y - 8} textAnchor="middle" 
                                      className="text-[9px] font-mono font-bold fill-cyan-400"
                                      initial={{ opacity: 0, y: p.y - 4 }}
                                      animate={{ opacity: 1, y: p.y - 8 }}
                                      transition={{ delay: i * 0.15 + 0.7, duration: 0.3 }}
                                    >
                                      {p.score}
                                    </motion.text>
                                  </g>
                                ))}
                              </>
                            );
                          })()}
                        </svg>
                      </div>
                      <div className="flex justify-between text-[9px] font-mono text-slate-500 pt-1">
                        <span>START</span>
                        <span>END</span>
                      </div>
                    </div>

                    {/* Category Comparison Bar Chart */}
                    <div className="glass-card rounded-xl p-5 border-white/[0.04] space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-violet-400" />
                          <span>Performance by Category</span>
                        </h4>
                        <span className="text-[9px] font-mono text-slate-500">AVERAGE SCORES</span>
                      </div>

                      <div className="space-y-3.5 h-[140px] overflow-y-auto scrollbar-none pt-1">
                        {modalAnalytics && modalAnalytics.categories.length > 0 ? (
                          modalAnalytics.categories.map((c, idx) => (
                            <div key={idx} className="space-y-1">
                              <div className="flex items-center justify-between text-[10px]">
                                <span className="font-mono text-slate-400 capitalize">{c.name}</span>
                                <span className="font-bold font-mono text-violet-400">{c.avg}%</span>
                              </div>
                              <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden relative">
                                <motion.div 
                                  className="h-full bg-gradient-to-r from-violet-500 to-indigo-400 rounded-full"
                                  initial={{ width: 0 }}
                                  animate={{ width: `${c.avg}%` }}
                                  transition={{ duration: 1, ease: "easeOut" }}
                                />
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-8 text-xs text-slate-500 italic">
                            No categories available
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Detailed Analytics Panel (with accurate Tie labels) */}
                  {modalAnalytics && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-4 rounded-xl bg-slate-950/30 border border-white/5 space-y-1">
                        <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Avg Response Length</div>
                        <div className="text-lg font-bold text-white font-mono">{modalAnalytics.avgResponseLength} <span className="text-xs text-slate-400 font-sans">words</span></div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-950/30 border border-white/5 space-y-1">
                        <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Avg Time Per Question</div>
                        <div className="text-lg font-bold text-white font-mono">{modalAnalytics.avgResponseTime} <span className="text-xs text-slate-400 font-sans">seconds</span></div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-950/30 border border-white/5 space-y-1 min-w-0">
                        <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider truncate">Best Answered Question</div>
                        <div className="text-xs font-bold text-cyan-400 truncate" title={modalAnalytics.bestQLabel}>
                          {modalAnalytics.bestQLabel}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-slate-950/30 border border-white/5 space-y-1 min-w-0">
                        <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider truncate">Most Difficult Question</div>
                        <div className="text-xs font-bold text-red-400 truncate" title={modalAnalytics.worstQLabel}>
                          {modalAnalytics.worstQLabel}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Feedback summary */}
                  <div className="glass-card rounded-xl p-6 border-white/[0.04] space-y-3">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Coach Evaluation Summary</span>
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed font-sans">{selectedSession.feedback}</p>
                  </div>

                  {/* Strengths & Weaknesses */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="p-5 rounded-xl border border-emerald-500/10 bg-emerald-500/[0.02] space-y-3">
                      <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                        <CheckSquare className="w-4 h-4" />
                        <span>Demonstrated Key Strengths</span>
                      </h4>
                      <ul className="space-y-2.5 text-xs text-slate-300">
                        {(selectedSession.strengths || []).map((s, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-emerald-500">✓</span>
                            <span className="leading-relaxed">{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-5 rounded-xl border border-red-500/10 bg-red-500/[0.02] space-y-3">
                      <h4 className="text-xs font-bold text-red-400 uppercase tracking-widest flex items-center gap-2">
                        <ShieldAlert className="w-4 h-4" />
                        <span>Core Gaps Requiring Preparation</span>
                      </h4>
                      <ul className="space-y-2.5 text-xs text-slate-300">
                        {(selectedSession.weak_skills || []).map((s, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="text-red-500">✦</span>
                            <span className="leading-relaxed">{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Question Breakdown */}
                  <div className="space-y-4 pt-2">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                      <BookOpen className="w-3.5 h-3.5 text-violet-400" />
                      <span>Detailed Question Breakdown</span>
                    </h4>
                    
                    <div className="space-y-4">
                      {modalQuestions.map((q) => (
                        <div key={q.id} className="p-5 rounded-xl border border-white/5 bg-slate-950/30 space-y-4">
                          <div className="flex items-start justify-between gap-4">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-mono text-slate-500">QUESTION #{q.order_index + 1}</span>
                                <span className="text-slate-800">•</span>
                                <span className="text-[9px] font-mono uppercase bg-slate-900 border border-white/5 px-2 py-0.5 rounded text-slate-400">{q.question_type}</span>
                                <span className={`text-[9px] font-mono uppercase bg-slate-900 border border-white/5 px-2 py-0.5 rounded text-slate-400`}>Level: {q.question_difficulty}</span>
                              </div>
                              <h5 className="text-sm font-semibold text-slate-200 mt-2 leading-relaxed font-display">{q.question_text}</h5>
                            </div>
                            {q.score !== null && (
                              <span className="text-xs font-bold font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-3 py-1 rounded-lg flex-shrink-0">
                                {q.score}/100
                              </span>
                            )}
                          </div>

                          {q.user_answer ? (
                            <div className="text-xs bg-slate-950/60 border border-white/5 p-4 rounded-xl text-slate-300 font-mono leading-relaxed whitespace-pre-wrap">
                              <span className="text-slate-500 block text-[9px] uppercase font-bold mb-2 tracking-wider font-mono">Submitted Answer:</span>
                              {q.user_answer}
                            </div>
                          ) : (
                            <div className="text-xs text-slate-500 italic pl-1">No answer submitted.</div>
                          )}

                          {q.feedback && (
                            <div className="text-xs text-slate-400 pl-4 border-l-2 border-cyan-500/30 space-y-2">
                              <span className="font-bold text-slate-300 block text-[9px] uppercase tracking-wider font-mono">Evaluation Breakdown:</span>
                              <p className="leading-relaxed font-sans">{q.feedback}</p>
                              {q.strengths && q.strengths.length > 0 && (
                                <div className="space-y-0.5">
                                  <span className="text-[10px] text-emerald-400 font-bold block font-mono">Strengths:</span>
                                  <ul className="list-disc pl-4 text-slate-300 font-sans">
                                    {q.strengths.map((str, sIdx) => <li key={sIdx}>{str}</li>)}
                                  </ul>
                                </div>
                              )}
                              {q.improvements && q.improvements.length > 0 && (
                                <div className="space-y-0.5 pt-1">
                                  <span className="text-[10px] text-amber-400 font-bold block font-mono">Improvements:</span>
                                  <ul className="list-disc pl-4 text-slate-300 font-sans">
                                    {q.improvements.map((imp, iIdx) => <li key={iIdx}>{imp}</li>)}
                                  </ul>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
