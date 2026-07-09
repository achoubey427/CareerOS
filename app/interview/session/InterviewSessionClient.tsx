'use client';

import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Clock, Code, Award, Sparkles, Target, 
  CheckCircle2, ChevronRight, ChevronLeft, RefreshCw, AlertCircle, 
  HelpCircle, Send, Play, Pause, BookOpen, CheckSquare, ShieldAlert, 
  Cpu, Terminal, Check, ArrowUpRight, GraduationCap, Info, TrendingUp, BarChart3
} from 'lucide-react';
import type { InterviewSession, InterviewQuestion } from '@/types/interview';
import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';

interface InterviewSessionClientProps {
  initialSession: InterviewSession;
  initialQuestions: InterviewQuestion[];
  roadmap?: any;
}

interface InterviewerPersona {
  name: string;
  title: string;
  avatar: string;
  greeting: string;
  style: string;
  getComment: (idx: number, type: string, answered: boolean, score: number | null) => string;
}

const PERSONAS: Record<string, InterviewerPersona> = {
  technical: {
    name: 'Dr. Evelyn Vance',
    title: 'Principal AI Architect',
    avatar: '👩‍💻',
    greeting: 'Hello, let\'s dig into the technical core of the system. I will look for algorithmic efficiency, clean syntax, and structured reasoning.',
    style: 'Deeply analytical, asks to optimize complexity and justify architectural compromises.',
    getComment: (idx, type, answered, score) => {
      if (!answered) {
        return `Let's tackle Question #${idx + 1}. We are looking at a ${type} scenario. Break down your logic clearly, and think about optimal runtime complexity.`;
      }
      if (score !== null) {
        if (score >= 85) {
          return `Excellent depth. A score of ${score} reflects solid algorithmic reasoning. Let's build on this momentum.`;
        }
        return `Understood. That's a correct direction, though we can refine edge cases. Note the suggestions for syntax optimization.`;
      }
      return `Processing your code. Let's run a telemetry audit on structural efficiency.`;
    }
  },
  behavioral: {
    name: 'Marcus Brody',
    title: 'VP of Engineering',
    avatar: '👨‍💼',
    greeting: 'Welcome! I\'m here to discuss your leadership, conflict resolution, and soft skill patterns. Tell me a story about your projects.',
    style: 'Focuses on team alignment, client empathy, and ownership culture.',
    getComment: (idx, type, answered, score) => {
      if (!answered) {
        return `Question #${idx + 1} is behavioral. I highly suggest using the STAR template (Situation, Task, Action, Result) to format your response.`;
      }
      if (score !== null) {
        if (score >= 80) {
          return `Great situational awareness. Good work emphasizing individual action and concrete outcomes. Let's move to the next context.`;
        }
        return `I appreciate your explanation. For subsequent questions, try to emphasize measurable outcome metrics more clearly.`;
      }
      return `Analyzing your answer structure. Let's see how you managed team velocity and conflicts here.`;
    }
  },
  system_design: {
    name: 'Sarah Jenkins',
    title: 'Staff Reliability Engineer',
    avatar: '👩‍🚀',
    greeting: 'Hi, let\'s scale some infrastructure today. Let\'s outline how you design reliable, low-latency, and distributed systems.',
    style: 'Focuses on scale, bottlenecks, replication, caching, and failover design.',
    getComment: (idx, type, answered, score) => {
      if (!answered) {
        return `Let's work through Question #${idx + 1}. Try to highlight databases, message queues, bottleneck constraints, and service layout.`;
      }
      if (score !== null) {
        if (score >= 85) {
          return `Impressive design choices. Your bottleneck isolation approach is very solid. Let's move to the next layout.`;
        }
        return `I see. That topology works, though cache invalidation or replica lag could be a bottleneck. Let's look at the next prompt.`;
      }
      return `Tracing pipeline scale. Let's review service architecture layers and redundancy boundaries.`;
    }
  },
  general: {
    name: 'Alex Rivera',
    title: 'Principal Technical Coach',
    avatar: '🧑‍🏫',
    greeting: 'Welcome to CareerOS Mock Workspace. I\'ll audit your overall preparedness across technical capability and communication fields.',
    style: 'Helpful and structured, focus on confidence and professional presentation.',
    getComment: (idx, type, answered, score) => {
      if (!answered) {
        return `Let's look at Question #${idx + 1}. Read the prompt carefully, organize your thoughts, and submit when ready.`;
      }
      if (score !== null) {
        if (score >= 80) {
          return `Nice work. You presented the solution with clear structured communication. Let's proceed.`;
        }
        return `Good try. Look at the coach feedback below to align your concepts. Let's look at the next area.`;
      }
      return `Auditing communication syntax. Calculating your preparedness rating.`;
    }
  }
};

const thinkingLogs = [
  'Initializing neural evaluation telemetry pipeline...',
  'Parsing response vocabulary and structural tone...',
  'Matching content keywords against target job guidelines...',
  'Auditing answer logic, code syntax, and design rules...',
  'Formulating grade scores and constructive suggestions...',
  'Finalizing evaluation checkpoints...'
];

export default function InterviewSessionClient({ initialSession, initialQuestions, roadmap }: InterviewSessionClientProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  // Session & Questions states
  const [session, setSession] = useState<InterviewSession>(initialSession);
  const [questions, setQuestions] = useState<InterviewQuestion[]>(initialQuestions);
  
  // Current active question index
  const [currentIdx, setCurrentIdx] = useState(0);
  
  // Active inputs
  const [userAnswer, setUserAnswer] = useState('');
  const [explanationText, setExplanationText] = useState('');
  
  // Timer States
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isTimerPaused, setIsTimerPaused] = useState(false);
  
  // Question-specific timers (seconds spent per question index)
  const [qTimers, setQTimers] = useState<number[]>(() => Array(initialQuestions.length).fill(0));
  
  // Coding mode programming language and active editor tab
  const [activeLang, setActiveLang] = useState(initialSession.programming_language || 'TypeScript');
  const [codeTab, setCodeTab] = useState<'code' | 'explanation'>('code');
  
  // Loading & UX States
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // AI thinking terminal state
  const [thinkingStep, setThinkingStep] = useState(0);

  // Score Count-up & recommendation reveal states for active completed view
  const [overallAnimatedScore, setOverallAnimatedScore] = useState(0);
  const [showRecommendationBadge, setShowRecommendationBadge] = useState(false);

  // Active Question reference
  const currentQuestion = questions[currentIdx];

  // AI Interviewer Persona profile selected based on interview type
  const persona: InterviewerPersona = useMemo(() => {
    const type = session.interview_type || 'general';
    return PERSONAS[type] || PERSONAS.general;
  }, [session.interview_type]);

  const isSessionEnded = session.status === 'completed';

  // 1. Resume unfinished interview on load: continue from last unanswered question
  useEffect(() => {
    const firstUnanswered = initialQuestions.findIndex(q => q.user_answer === null);
    if (firstUnanswered !== -1) {
      setCurrentIdx(firstUnanswered);
    }
  }, [initialQuestions]);

  // Restore timer state from localStorage once on mount
  useEffect(() => {
    const savedTime = localStorage.getItem(`timer_${session.id}`);
    if (savedTime) {
      setSecondsElapsed(parseInt(savedTime, 10));
    } else if (session.actual_duration_minutes) {
      setSecondsElapsed(session.actual_duration_minutes * 60);
    }
  }, [session.id, session.actual_duration_minutes]);

  // 2. Set up timer (only if session is in_progress / pending)
  useEffect(() => {
    if (session.status !== 'in_progress' && session.status !== 'pending') return;
    if (isTimerPaused) return;

    const timer = setInterval(() => {
      setSecondsElapsed((prev) => {
        const next = prev + 1;
        localStorage.setItem(`timer_${session.id}`, String(next));
        return next;
      });
      // Increment active question timer
      setQTimers(prev => {
        const next = [...prev];
        if (next[currentIdx] !== undefined) {
          next[currentIdx] += 1;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [session.status, isTimerPaused, currentIdx, session.id]);

  // Score count-up animator on completed screen
  useEffect(() => {
    if (isSessionEnded && session.overall_score !== null) {
      let start = 0;
      const end = session.overall_score;
      if (end === 0) {
        setOverallAnimatedScore(0);
        setShowRecommendationBadge(true);
        return;
      }
      setShowRecommendationBadge(false);
      const duration = 1000; // 1s total animation duration
      const stepTime = Math.max(10, Math.floor(duration / end));
      const timer = setInterval(() => {
        start += 1;
        setOverallAnimatedScore(start);
        if (start >= end) {
          clearInterval(timer);
          setShowRecommendationBadge(true);
        }
      }, stepTime);
      return () => clearInterval(timer);
    }
  }, [isSessionEnded, session.overall_score]);

  // 3. Load draft or answer on question change
  useEffect(() => {
    if (currentQuestion) {
      // Try to load draft from localStorage
      const codeDraft = localStorage.getItem(`draft_${session.id}_${currentQuestion.id}`);
      const expDraft = localStorage.getItem(`draft_exp_${session.id}_${currentQuestion.id}`);
      
      if (currentQuestion.score === null) {
        setUserAnswer(codeDraft !== null ? codeDraft : (currentQuestion.user_answer || ''));
        setExplanationText(expDraft !== null ? expDraft : '');
      } else {
        // If question is graded, parse code and explanation if they were concatenated
        const fullAns = currentQuestion.user_answer || '';
        if (fullAns.includes('/* --- EXPLANATION --- */')) {
          const parts = fullAns.split('/* --- EXPLANATION --- */');
          setUserAnswer(parts[0].trim());
          setExplanationText(parts[1].trim());
        } else {
          setUserAnswer(fullAns);
          setExplanationText('');
        }
      }
      
      setError(null);
      setCodeTab('code');

      // Reset textarea height
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.style.height = 'auto';
          textareaRef.current.style.height = `${Math.max(160, textareaRef.current.scrollHeight)}px`;
        }
      }, 50);
    }
  }, [currentIdx, currentQuestion, session.id]);

  // 4. Auto-save answers draft to local storage
  useEffect(() => {
    if (!currentQuestion || currentQuestion.score !== null) return;
    
    if (userAnswer.trim()) {
      localStorage.setItem(`draft_${session.id}_${currentQuestion.id}`, userAnswer);
    } else {
      localStorage.removeItem(`draft_${session.id}_${currentQuestion.id}`);
    }
  }, [userAnswer, currentQuestion, session.id]);

  useEffect(() => {
    if (!currentQuestion || currentQuestion.score !== null) return;
    
    if (explanationText.trim()) {
      localStorage.setItem(`draft_exp_${session.id}_${currentQuestion.id}`, explanationText);
    } else {
      localStorage.removeItem(`draft_exp_${session.id}_${currentQuestion.id}`);
    }
  }, [explanationText, currentQuestion, session.id]);

  const getWordCount = (text: string) => {
    return text.trim() ? text.trim().split(/\s+/).length : 0;
  };

  const getAnswerLengthTip = (text: string) => {
    const words = getWordCount(text);
    if (words === 0) return { label: 'Empty answer', color: 'text-slate-600' };
    if (words < 80) return { label: 'Brief reply (aim for >150 words to demonstrate expertise)', color: 'text-amber-500' };
    if (words <= 350) return { label: 'Optimal length response', color: 'text-cyan-400' };
    return { label: 'Very comprehensive answer', color: 'text-indigo-400' };
  };

  const formatCountdown = () => {
    const totalLimit = (session.duration_minutes || 30) * 60;
    const timeLeft = Math.max(0, totalLimit - secondsElapsed);
    const m = Math.floor(timeLeft / 60);
    const s = timeLeft % 60;
    
    const formatted = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    
    // Warning thresholds
    let colorClass = 'text-cyan-400 border-cyan-500/20 bg-cyan-950/20';
    if (timeLeft === 0) {
      return { text: 'TIME EXPIRED', color: 'text-red-500 border-red-500/50 bg-red-950/40 animate-pulse', minutes: 0, seconds: 0 };
    } else if (timeLeft <= 60) {
      colorClass = 'text-red-500 border-red-500/40 bg-red-950/30 animate-pulse font-extrabold';
    } else if (timeLeft <= 300) {
      colorClass = 'text-amber-500 border-amber-500/30 bg-amber-950/20';
    }
    return { text: formatted, color: colorClass, minutes: m, seconds: s };
  };

  const formatElapsed = () => {
    const m = Math.floor(secondsElapsed / 60);
    const s = secondsElapsed % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleFinishInterview = useCallback(async () => {
    if (completing) return; // Prevent double-clicks
    setCompleting(true);
    setError(null);

    try {
      const actualMinutes = Math.round(secondsElapsed / 60);
      const response = await fetch('/api/interview/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: session.id,
          actual_duration_minutes: actualMinutes
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to complete interview session.');
      }

      // Remove the session timer from localStorage
      localStorage.removeItem(`timer_${session.id}`);

      // Update session locally to show completed dashboard summary
      setSession(result.session);
    } catch (err: any) {
      console.error('Complete Session Error:', err);
      setError(err.message || 'Failed to complete interview.');
      setCompleting(false);
    }
  }, [session.id, secondsElapsed, completing]);

  // 5. Auto-conclude interview session when time expires
  useEffect(() => {
    const totalLimit = (session.duration_minutes || 30) * 60;
    const timeLeft = Math.max(0, totalLimit - secondsElapsed);
    
    if (timeLeft === 0 && (session.status === 'in_progress' || session.status === 'pending') && !completing) {
      handleFinishInterview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsElapsed, session.status, session.duration_minutes, completing]);

  // Auto-resize textarea height handler
  const handleTextareaInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const target = e.currentTarget;
    target.style.height = 'auto';
    target.style.height = `${target.scrollHeight}px`;
  };

  const handleSubmitAnswer = async () => {
    if (!currentQuestion || submitting) return;
    
    // In coding mode, concatenate explanation if provided
    let finalAnswer = userAnswer;
    if (currentQuestion.answer_type === 'code' && explanationText.trim()) {
      finalAnswer = `${userAnswer.trim()}\n\n/* --- EXPLANATION --- */\n${explanationText.trim()}`;
    }

    if (!finalAnswer.trim()) return;
    
    setSubmitting(true);
    setError(null);

    try {
      const actualMinutes = Math.round(secondsElapsed / 60);
      const response = await fetch('/api/interview/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_id: currentQuestion.id,
          user_answer: finalAnswer,
          actual_duration_minutes: actualMinutes
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to submit answer.');
      }

      // Clear draft auto-saves only after successful AI grading
      localStorage.removeItem(`draft_${session.id}_${currentQuestion.id}`);
      localStorage.removeItem(`draft_exp_${session.id}_${currentQuestion.id}`);

      // Update question state with evaluation results
      const updatedQuestions = [...questions];
      updatedQuestions[currentIdx] = result.question;
      setQuestions(updatedQuestions);
      
      // Update session answered_questions count locally
      setSession(prev => ({
        ...prev,
        answered_questions: prev.answered_questions + (currentQuestion.user_answer ? 0 : 1)
      }));
    } catch (err: any) {
      console.error('Answer Submit Error:', err);
      setError(err.message || 'Failed to evaluate answer.');
    } finally {
      setSubmitting(false);
    }
  };

  // Keyboard Shortcuts: Ctrl+Enter to submit, and Tab indent support inside editor
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (isTimerPaused) return; // Disable shortcuts inside pause mode
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmitAnswer();
    }
    if (e.key === 'Tab' && currentQuestion?.answer_type === 'code') {
      e.preventDefault();
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const val = textarea.value;
      const newVal = val.substring(0, start) + "  " + val.substring(end);
      setUserAnswer(newVal);
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 2;
      }, 0);
    }
  };

  const handleInsertStarTemplate = () => {
    const template = `[Situation]\nDescribe the context, challenge, or background details...\n\n[Task]\nExplain your specific responsibility or goal in that situation...\n\n[Action]\nDetail the actions you took, skills used, and how you solved it...\n\n[Result]\nState the measurable outcomes, metrics, or takeaways...`;
    const targetVal = codeTab === 'explanation' ? explanationText : userAnswer;
    
    if (!targetVal.trim() || confirm('This will replace your current answer content. Do you want to proceed?')) {
      if (codeTab === 'explanation') {
        setExplanationText(template);
      } else {
        setUserAnswer(template);
      }
      
      if (textareaRef.current) {
        setTimeout(() => {
          textareaRef.current!.focus();
          textareaRef.current!.style.height = 'auto';
          textareaRef.current!.style.height = `${textareaRef.current!.scrollHeight}px`;
        }, 50);
      }
    }
  };

  // Incremental AI thinking steps
  useEffect(() => {
    let interval: any;
    if (submitting) {
      setThinkingStep(0);
      interval = setInterval(() => {
        setThinkingStep(prev => (prev < thinkingLogs.length - 1 ? prev + 1 : prev));
      }, 1300);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [submitting]);

  // Find next milestone suggestion if linked to a roadmap
  const getNextRoadmapMilestone = () => {
    if (!roadmap || !session.milestone_id) return null;
    const phases = roadmap.roadmap_json?.phases || [];
    
    // Find all milestones in order
    const allMilestones: any[] = [];
    phases.forEach((p: any) => {
      (p.milestones || []).forEach((m: any) => {
        allMilestones.push({ ...m, phaseTitle: p.title });
      });
    });

    const milestoneIdx = allMilestones.findIndex(m => m.id === session.milestone_id);
    if (milestoneIdx !== -1 && milestoneIdx < allMilestones.length - 1) {
      return allMilestones[milestoneIdx + 1];
    }
    return null;
  };

  const nextMilestone = getNextRoadmapMilestone();
  const timerInfo = formatCountdown();
  const progressPercent = session.total_questions > 0 
    ? (session.answered_questions / session.total_questions) * 100 
    : 0;

  // Analytics helper for final board
  const reportAnalytics = useMemo(() => {
    if (!isSessionEnded || questions.length === 0) return null;

    const answered = questions.filter(q => q.user_answer !== null);
    const scoredQuestions = answered.filter(q => q.score !== null);
    
    // Average response length (words)
    let totalWords = 0;
    answered.forEach(q => {
      totalWords += q.user_answer ? q.user_answer.trim().split(/\s+/).length : 0;
    });
    const avgResponseLength = answered.length > 0 ? Math.round(totalWords / answered.length) : 0;

    // Best and Worst Answered Questions (with accurate Tie detection logic)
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

    // Average response time per question (seconds)
    const totalDuration = session.actual_duration_minutes || 0;
    const avgResponseTime = answered.length > 0 ? Math.round((totalDuration * 60) / answered.length) : 0;

    // Performance by Category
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

    // Hiring Recommendation Badge text & styling
    let recommendation = 'No Recommendation';
    let recommendationColor = 'text-slate-400 border-slate-500/20 bg-slate-950/20';
    const score = session.overall_score || 0;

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
  }, [isSessionEnded, questions, session.overall_score, session.actual_duration_minutes]);

  // Renders the Final Evaluation Summary Board
  if (isSessionEnded) {
    return (
      <div className="min-h-screen bg-space text-white relative">
        <div className="fixed inset-0 cyber-grid-animated opacity-10 pointer-events-none" />
        <div className="fixed inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(6,182,212,0.08),transparent)] pointer-events-none" />

        <div className="max-w-5xl mx-auto px-6 py-12 relative z-10 space-y-8 animate-fade-in">
          
          {/* Header */}
          <div className="text-center space-y-2">
            <span className="text-4xl select-none">🏆</span>
            <h1 className="font-display font-bold text-3xl sm:text-4xl bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent tracking-tight">
              Mock Interview Evaluation Board
            </h1>
            <p className="text-slate-400 text-sm">
              Session completed. Your answers have been audited by the CareerOS AI panel.
            </p>
          </div>

          {/* Core Scoring Layout */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            
            {/* Overall Score Circle (4 cols) */}
            <div className="md:col-span-4 glass-card rounded-2xl p-5 text-center flex flex-col items-center justify-center relative overflow-hidden">
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-br" />
              
              <div className="text-slate-500 text-[10px] font-mono tracking-widest uppercase mb-4">Overall Score</div>
              
              <div className="relative w-32 h-32 flex items-center justify-center">
                <svg className="absolute w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,0.03)" strokeWidth="6" fill="transparent" />
                  <motion.circle 
                    cx="50" cy="50" r="44" 
                    stroke="url(#cyanIndigoGrad)" strokeWidth="6" fill="transparent" 
                    strokeLinecap="round"
                    strokeDasharray="276.4"
                    initial={{ strokeDashoffset: 276.4 }}
                    animate={{ strokeDashoffset: 276.4 - (276.4 * overallAnimatedScore) / 100 }}
                    transition={{ duration: 0.1 }}
                  />
                  <defs>
                    <linearGradient id="cyanIndigoGrad" x1="1" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06b6d4" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                  </defs>
                </svg>
                
                <div className="text-center">
                  <div className="text-3xl font-extrabold font-mono text-white tracking-tight">{overallAnimatedScore}</div>
                  <div className="text-[10px] text-slate-500 font-mono tracking-wider mt-0.5">/100</div>
                </div>
              </div>

              <AnimatePresence>
                {showRecommendationBadge && reportAnalytics && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className={`mt-4 px-3.5 py-1 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider ${reportAnalytics.recommendationColor}`}
                  >
                    {reportAnalytics.recommendation}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* SVG Radar Chart (with smooth vertices and expanding polygon animations) */}
            <div className="md:col-span-4 glass-card rounded-2xl p-5 text-center flex flex-col items-center justify-center relative overflow-hidden">
              <div className="text-slate-500 text-[10px] font-mono tracking-widest uppercase mb-3">Skill Radar Dimensions</div>
              
              <svg className="w-full h-full max-h-[140px] mx-auto" viewBox="0 0 200 200">
                <defs>
                  <radialGradient id="radarGrad" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor="rgba(6, 182, 212, 0.15)" />
                    <stop offset="100%" stopColor="rgba(99, 102, 241, 0.05)" />
                  </radialGradient>
                  <linearGradient id="polyGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity="0.3" />
                  </linearGradient>
                </defs>

                <polygon points="100,20 180,100 100,180 20,100" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                <polygon points="100,40 160,100 100,160 40,100" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                <polygon points="100,60 140,100 100,140 60,100" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
                <polygon points="100,80 120,100 100,120 80,100" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />

                <line x1="100" y1="20" x2="100" y2="180" stroke="rgba(255,255,255,0.08)" strokeDasharray="3" />
                <line x1="20" y1="100" x2="180" y2="100" stroke="rgba(255,255,255,0.08)" strokeDasharray="3" />

                {(() => {
                  const t = 100 - (Math.max(5, session.technical_score || 0) * 0.75);
                  const c = 100 + (Math.max(5, session.communication_score || 0) * 0.75);
                  const f = 100 + (Math.max(5, session.confidence_score || 0) * 0.75);
                  const p = 100 - (Math.max(5, session.problem_solving_score || 0) * 0.75);
                  return (
                    <>
                      <motion.polygon 
                        initial={{ points: "100,100 100,100 100,100 100,100" }}
                        animate={{ points: `100,${t} ${c},100 100,${f} ${p},100` }}
                        transition={{ duration: 1.2, ease: "easeOut" }}
                        fill="url(#polyGrad)" 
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

            {/* Sub-score progress bars (4 cols) */}
            <div className="md:col-span-4 glass-card rounded-2xl p-5 flex flex-col justify-between gap-3.5 relative">
              <div className="text-slate-500 text-[10px] font-mono tracking-widest uppercase mb-1">Performance Matrix</div>
              
              <div className="space-y-3">
                {[
                  { label: 'Technical Ability', val: session.technical_score, gradient: 'from-cyan-500 to-cyan-400' },
                  { label: 'Communication Style', val: session.communication_score, gradient: 'from-violet-500 to-indigo-400' },
                  { label: 'Confidence Delivery', val: session.confidence_score, gradient: 'from-amber-500 to-amber-400' },
                  { label: 'Problem Solving Skill', val: session.problem_solving_score, gradient: 'from-pink-500 to-pink-400' },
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

          {/* SVG Visual Charts: Performance Timeline & Category Comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* SVG Performance Timeline line chart */}
            <div className="glass-card rounded-xl p-5 border-white/[0.04] space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-cyan-400" />
                  <span>Performance Timeline</span>
                </h4>
                <span className="text-[9px] font-mono text-slate-500">SCORE PER QUESTION</span>
              </div>
              
              <div className="h-[140px] flex items-end justify-center relative pt-2">
                {reportAnalytics && reportAnalytics.isFlatTimeline ? (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-xs font-mono text-slate-500 font-bold uppercase tracking-wider">
                      No significant score variation
                    </span>
                  </div>
                ) : null}

                <svg className="w-full h-full" viewBox="0 0 300 120" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="timelineAreaGradReport" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  <line x1="0" y1="30" x2="300" y2="30" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                  <line x1="0" y1="60" x2="300" y2="60" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />
                  <line x1="0" y1="90" x2="300" y2="90" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />

                  {(() => {
                    const scoredQs = questions.filter(q => q.score !== null);
                    if (scoredQs.length === 0) return null;
                    
                    const points = scoredQs.map((q, idx) => {
                      const x = idx * (300 / Math.max(1, scoredQs.length - 1));
                      const y = 110 - ((q.score || 0) * 0.9);
                      return { x, y, score: q.score };
                    });

                    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                    const areaPath = `${linePath} L ${points[points.length-1].x} 115 L ${points[0].x} 115 Z`;

                    return (
                      <>
                        <path d={areaPath} fill="url(#timelineAreaGradReport)" />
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
              <div className="flex justify-between text-[9px] font-mono text-slate-500">
                <span>START</span>
                <span>END</span>
              </div>
            </div>

            {/* SVG Category Comparison Bar Chart */}
            <div className="glass-card rounded-xl p-5 border-white/[0.04] space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-violet-400" />
                  <span>Performance by Category</span>
                </h4>
                <span className="text-[9px] font-mono text-slate-500">AVERAGE SCORES</span>
              </div>

              <div className="space-y-3.5 h-[140px] overflow-y-auto scrollbar-none pt-1">
                {reportAnalytics && reportAnalytics.categories.length > 0 ? (
                  reportAnalytics.categories.map((c, idx) => (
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
                          transition={{ duration: 1, ease: 'easeOut' }}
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

          {/* Detailed Analytics panel (Best/worst Q, Word count, elapsed time) */}
          {reportAnalytics && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-950/40 border border-white/5 space-y-1">
                <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Average Response Length</div>
                <div className="text-lg font-bold text-white font-mono">{reportAnalytics.avgResponseLength} <span className="text-xs text-slate-400 font-sans">words</span></div>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/40 border border-white/5 space-y-1">
                <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Avg Time Per Question</div>
                <div className="text-lg font-bold text-white font-mono">{reportAnalytics.avgResponseTime} <span className="text-xs text-slate-400 font-sans">seconds</span></div>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/40 border border-white/5 space-y-1 min-w-0">
                <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider truncate">Best Answered Question</div>
                <div className="text-xs font-bold text-cyan-400 truncate" title={reportAnalytics.bestQLabel}>
                  {reportAnalytics.bestQLabel}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/40 border border-white/5 space-y-1 min-w-0">
                <div className="text-[9px] font-mono text-slate-500 uppercase tracking-wider truncate">Most Difficult Question</div>
                <div className="text-xs font-bold text-red-400 truncate" title={reportAnalytics.worstQLabel}>
                  {reportAnalytics.worstQLabel}
                </div>
              </div>
            </div>
          )}

          {/* Feedback & Roadmap suggest */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            
            {/* Feedback debrief (7 cols) */}
            <div className="md:col-span-7 glass-card rounded-2xl p-6 border-white/[0.04] space-y-4">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Coach Debrief Feedback</span>
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed font-sans">{session.feedback}</p>
            </div>

            {/* Next Roadmap Suggest / Action card (5 cols) */}
            <div className="md:col-span-5 space-y-6">
              {nextMilestone ? (
                <div className="glass-card rounded-2xl p-6 border-cyan-500/20 bg-cyan-500/[0.02] relative overflow-hidden flex flex-col justify-between h-full min-h-[220px]">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-[radial-gradient(circle_at_center,rgba(6,182,212,0.1),transparent)] pointer-events-none" />
                  
                  <div className="space-y-3.5">
                    <span className="bg-cyan-500/10 border border-cyan-500/20 px-3 py-0.5 rounded-full text-[9px] font-bold tracking-widest text-cyan-400 select-none uppercase font-mono">
                      Next Milestone Target
                    </span>
                    
                    <div>
                      <h4 className="text-sm font-bold text-slate-100 font-display line-clamp-1">{nextMilestone.title}</h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-normal font-sans line-clamp-3">
                        Phase: {nextMilestone.phaseTitle}. Continue following your customized career syllabus checklist.
                      </p>
                    </div>
                  </div>

                  <Link 
                    href="/roadmap"
                    className="w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs uppercase tracking-wider py-2.5 rounded-xl transition-all inline-flex items-center justify-center gap-1.5 mt-4"
                  >
                    <span>Proceed to Milestone</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="glass-card rounded-2xl p-6 border-white/[0.04] bg-slate-950/20 relative overflow-hidden flex flex-col justify-between h-full min-h-[220px]">
                  <div className="space-y-3.5">
                    <span className="bg-slate-900 border border-white/5 px-3 py-0.5 rounded-full text-[9px] font-bold tracking-widest text-slate-400 select-none uppercase font-mono">
                      Roadmap Sync
                    </span>
                    <div>
                      <h4 className="text-sm font-bold text-slate-200">Roadmap syllabus complete!</h4>
                      <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed font-sans">
                        You have addressed the core mock targets linked to this career roadmap, or haven&apos;t mapped this session to a specific active roadmap goal.
                      </p>
                    </div>
                  </div>

                  <Link 
                    href="/roadmap"
                    className="w-full bg-slate-900 border border-white/10 hover:border-white/20 text-slate-300 font-bold text-xs uppercase tracking-wider py-2.5 rounded-xl transition-all inline-flex items-center justify-center gap-1.5 mt-4"
                  >
                    <span>Inspect Syllabus Panel</span>
                    <GraduationCap className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Strengths */}
            <div className="glass-card rounded-2xl p-6 border-emerald-500/10 bg-emerald-500/[0.02] space-y-4 relative">
              <div className="hud-corner hud-corner-tl" style={{ borderColor: '#10b981' }} />
              <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Primary Key Strengths</span>
              </h3>
              <ul className="space-y-2 text-xs text-slate-300">
                {(session.strengths || []).map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="text-emerald-500 font-bold">✓</span>
                    <span className="leading-relaxed">{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Weak Skills */}
            <div className="glass-card rounded-2xl p-6 border-red-500/10 bg-red-500/[0.02] space-y-4 relative">
              <div className="hud-corner hud-corner-br" style={{ borderColor: '#f43f5e' }} />
              <h3 className="text-xs font-bold text-red-400 uppercase tracking-widest flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>Weak Skills Gaps Detected</span>
              </h3>
              <ul className="space-y-3 text-xs text-slate-300">
                {(session.weak_skills || []).map((s, idx) => (
                  <li key={idx} className="flex items-center justify-between gap-3 bg-slate-900/40 p-2.5 rounded-lg border border-white/5">
                    <div className="flex items-start gap-2">
                      <span className="text-red-500 font-bold mt-0.5">✦</span>
                      <span>{s}</span>
                    </div>
                    <Link 
                      href="/roadmap" 
                      className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 transition-colors uppercase font-mono tracking-wider"
                    >
                      Study Roadmap
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex justify-center pt-4">
            <Link
              href="/interview"
              className="bg-slate-900 border border-white/10 hover:bg-slate-800 text-white rounded-xl px-8 py-3.5 font-semibold text-sm transition-colors flex items-center gap-2 no-min"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Interview Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-space text-white relative">
      <div className="fixed inset-0 cyber-grid-animated opacity-10 pointer-events-none" />
      
      {/* Telemetry HUD Header */}
      <header className="relative z-20 border-b border-white/[0.06] bg-slate-950/90 backdrop-blur-md sticky top-0">
        <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/interview" className="text-slate-400 hover:text-white transition-colors no-min">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            
            <div className="hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Workspace Status: {session.status}</span>
                {session.company_name && (
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-900 border border-white/5 px-2 py-0.2 rounded uppercase">
                    Target: {session.company_name}
                  </span>
                )}
              </div>
              <h1 className="text-xs sm:text-sm font-semibold text-white leading-none mt-1 capitalize flex items-center gap-2">
                <span>{session.target_role}</span>
                <span className="text-slate-600 font-normal">|</span>
                <span className="text-cyan-400 uppercase font-mono tracking-wider text-[11px]">{session.interview_type.replace('_', ' ')}</span>
                <span className="text-slate-600 font-normal">|</span>
                <span className="text-violet-400 uppercase font-mono tracking-wider text-[10px]">{session.difficulty}</span>
              </h1>
            </div>
          </div>

          {/* Central progress meter */}
          <div className="flex-1 max-w-md mx-6 hidden md:block">
            <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono mb-1 tracking-wider">
              <span>PROGRESS CHECKPOINTS</span>
              <span>{session.answered_questions} / {session.total_questions} COMPLETE</span>
            </div>
            <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-cyan-500 to-indigo-500 rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Pause/Resume buttons and ticking countdown timer */}
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setIsTimerPaused(!isTimerPaused)}
                className="p-2 rounded-xl bg-slate-900 border border-white/10 hover:bg-slate-800 transition-colors text-slate-400 hover:text-white no-min"
                title={isTimerPaused ? 'Resume Timer' : 'Pause Timer'}
              >
                {isTimerPaused ? <Play className="w-3.5 h-3.5 fill-current text-green-400" /> : <Pause className="w-3.5 h-3.5 text-amber-400" />}
              </button>
              
              <div className={`flex items-center gap-2 border rounded-xl px-4 py-2 font-mono text-xs font-bold transition-all ${timerInfo.color}`}>
                <Clock className="w-4 h-4" />
                <span>{timerInfo.text}</span>
              </div>

              {/* Elapsed Time representation */}
              <div className="text-[10px] font-mono text-slate-500 bg-slate-950/80 px-2 py-2 rounded-xl border border-white/5 hidden lg:block">
                ELAPSED: {formatElapsed()}
              </div>
            </div>

            {/* Complete button */}
            <button
              onClick={handleFinishInterview}
              disabled={completing || submitting}
              className="bg-red-600/20 border border-red-500/30 hover:bg-red-600/30 text-red-300 px-4.5 py-2.5 rounded-xl text-xs font-bold tracking-wider uppercase transition-colors disabled:opacity-40"
            >
              {completing ? 'Finalizing Interview...' : 'Finish Session'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace grid */}
      <div className="max-w-7xl mx-auto px-6 py-8 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Question Navigation */}
        <div className="lg:col-span-3 space-y-4">
          <div className="glass-card rounded-2xl p-5 border-white/[0.04] relative">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Practice Timeline</h3>
            
            {/* Navigation steps with connecting line */}
            <div className="relative pl-3 space-y-5">
              {/* Connector line */}
              <div className="absolute top-3 left-4.5 bottom-3.5 w-0.5 bg-slate-800" />
              
              {questions.map((q, idx) => {
                const isActive = idx === currentIdx;
                const isAnswered = q.user_answer !== null;
                
                return (
                  <button
                    key={q.id}
                    disabled={submitting || isTimerPaused}
                    onClick={() => setCurrentIdx(idx)}
                    className={`w-full text-left rounded-xl p-3 border transition-all flex items-center justify-between gap-3 no-min relative z-10 group ${
                      isActive 
                        ? 'border-cyan-500/30 bg-cyan-500/5 text-white font-semibold shadow-md shadow-cyan-950/20' 
                        : isAnswered 
                          ? 'border-emerald-500/10 bg-slate-900/30 text-slate-300 hover:border-emerald-500/25' 
                          : 'border-white/5 bg-slate-900/10 text-slate-500 hover:border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {/* Timeline indicator node */}
                      <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center transition-all ${
                        isActive 
                          ? 'bg-cyan-500 shadow-sm shadow-cyan-500/50 scale-110' 
                          : isAnswered 
                            ? 'bg-emerald-500 text-slate-950' 
                            : 'bg-slate-800 border border-slate-700'
                      }`}>
                        {isAnswered && !isActive ? (
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        ) : isActive ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-950" />
                        ) : null}
                      </div>
                      
                      <div className="flex flex-col text-left">
                        <span className="text-[9px] font-mono text-slate-500 leading-none">Q#{idx + 1}</span>
                        <span className="text-[11px] capitalize mt-0.5 truncate max-w-[110px]">
                          {q.question_type}
                        </span>
                      </div>
                    </div>

                    <span className="text-[9px] font-mono text-slate-500 bg-slate-950 px-1.5 py-0.2 rounded border border-white/5">
                      {q.question_difficulty}
                    </span>
                  </button>
                );
              })}
            </div>
            
            <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-between text-[10px] font-mono text-slate-500">
              <span>STATUS AUDIT</span>
              <span>{session.answered_questions} / {session.total_questions} SOLVED</span>
            </div>
          </div>
        </div>

        {/* Right Side: Active Workspace */}
        <div className="lg:col-span-9 space-y-6">
          
          {/* Pause overlay when active (Keyboard navigation & editing fully disabled) */}
          {isTimerPaused ? (
            <div className="glass-card rounded-2xl p-12 border-amber-500/20 bg-amber-500/[0.01] flex flex-col items-center justify-center text-center space-y-6 min-h-[480px]">
              <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center animate-pulse">
                <Pause className="w-8 h-8 text-amber-400" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-white font-display uppercase tracking-wider">Interview Paused</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed font-sans">
                  The countdown and active workspace are currently suspended. Resuming the workspace will restore code inputs and keyboard shortcuts.
                </p>
              </div>
              <Button 
                onClick={() => setIsTimerPaused(false)}
                className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase transition-all shadow-[0_0_15px_rgba(245,158,11,0.2)]"
              >
                Resume Interview
              </Button>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              
              {/* Thinking Overlay block during grading (with glassmorphic skeleton loader structure) */}
              {submitting ? (
                <motion.div
                  key="thinking"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  className="glass-card rounded-2xl p-8 border-cyan-500/20 bg-cyan-500/[0.02] flex flex-col items-center justify-center text-center space-y-6 min-h-[480px] relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-slate-950/40 pointer-events-none" />
                  
                  {/* Glowing Pulse Ring animation */}
                  <div className="relative w-24 h-24 flex items-center justify-center">
                    <div className="absolute inset-0 rounded-full border border-cyan-500/20 animate-ping opacity-30" />
                    <div className="absolute -inset-2 rounded-full border-2 border-cyan-500/10 animate-pulse" />
                    <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                      <Cpu className="w-8 h-8 text-cyan-400 animate-pulse" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-base font-bold font-display text-white">Coach Evaluation Process Active</h3>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                      Evaluating response vocabulary, design compromises, and correctness checkpoints.
                    </p>
                  </div>

                  {/* Console loader log */}
                  <div className="w-full max-w-lg bg-slate-950/80 border border-white/5 rounded-xl p-4 text-left font-mono text-[10px] text-slate-400 flex items-start gap-2.5">
                    <Terminal className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                    <div className="space-y-1 w-full">
                      <span className="text-cyan-400 block font-bold mb-1">[COACH_COGNITIVE_CONSOLE]</span>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-600">&gt;</span>
                        <span className="text-cyan-300 font-semibold">{thinkingLogs[thinkingStep]}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : currentQuestion ? (
                <motion.div
                  key={currentQuestion.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  className="space-y-6"
                >
                  
                  {/* AI Interviewer Persona Card: bubble conversational remark */}
                  <div className="glass-card rounded-2xl p-5 border-white/[0.04] flex items-start gap-4 relative bg-gradient-to-r from-slate-900/40 via-space to-slate-900/40 overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-[radial-gradient(circle_at_center,rgba(99,102,241,0.04),transparent)] pointer-events-none" />
                    
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500/10 to-cyan-500/10 border border-white/10 flex items-center justify-center text-2xl flex-shrink-0 shadow-md">
                      {persona.avatar}
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{persona.name}</span>
                        <span className="text-[9px] font-mono text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-white/5 uppercase tracking-wider">{persona.title}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed font-sans italic">
                        &quot;{persona.getComment(currentIdx, currentQuestion.question_type, currentQuestion.user_answer !== null, currentQuestion.score)}&quot;
                      </p>
                    </div>
                  </div>

                  {/* Question description card */}
                  <div className="glass-card rounded-2xl p-6 border-white/[0.04] relative overflow-hidden">
                    <div className="hud-corner hud-corner-tl" />
                    
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-slate-500">QUESTION {currentIdx + 1} OF {session.total_questions}</span>
                        <span className="text-slate-700">|</span>
                        <span className="text-xs font-mono capitalize text-cyan-400 flex items-center gap-1.5">
                          <Code className="w-3.5 h-3.5" />
                          <span>{currentQuestion.question_type}</span>
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-mono uppercase bg-slate-900 text-slate-400 border border-white/5 px-2.5 py-0.5 rounded tracking-wider">
                          Level: {currentQuestion.question_difficulty}
                        </span>
                        <span className="text-[9px] font-mono uppercase bg-slate-900 text-slate-400 border border-white/5 px-2.5 py-0.5 rounded tracking-wider">
                          Response: {currentQuestion.answer_type}
                        </span>
                      </div>
                    </div>

                    <p className="text-sm sm:text-base font-bold leading-relaxed text-slate-100 font-display">
                      {currentQuestion.question_text}
                    </p>
                  </div>

                  {/* Answer Workspace block */}
                  <div className="glass-card rounded-2xl p-6 border-white/[0.04] space-y-4 relative">
                    <div className="flex items-center justify-between border-b border-white/[0.03] pb-3.5 gap-4">
                      
                      {/* Tabs switch for coding modes */}
                      {currentQuestion.answer_type === 'code' ? (
                        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-white/5" role="tablist">
                          <button
                            role="tab"
                            aria-selected={codeTab === 'code'}
                            onClick={() => setCodeTab('code')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all no-min ${
                              codeTab === 'code' 
                                ? 'bg-cyan-500 text-slate-950 shadow-sm' 
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Code Solution
                          </button>
                          <button
                            role="tab"
                            aria-selected={codeTab === 'explanation'}
                            onClick={() => setCodeTab('explanation')}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-all no-min ${
                              codeTab === 'explanation' 
                                ? 'bg-cyan-500 text-slate-950 shadow-sm' 
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Approach Explanation
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <h3 id="workspace-title" className="text-xs font-bold text-slate-300 uppercase tracking-widest">Answer Workspace</h3>
                          {!userAnswer.trim() && currentQuestion.score === null && (
                            <button
                              type="button"
                              onClick={handleInsertStarTemplate}
                              className="text-[9px] font-bold text-cyan-400 hover:text-cyan-300 transition-colors uppercase tracking-widest font-mono flex items-center gap-1 bg-cyan-950/40 border border-cyan-500/20 px-2 py-0.5 rounded no-min"
                            >
                              <span>⚡ STAR Template</span>
                            </button>
                          )}
                        </div>
                      )}
                      
                      {/* Code language and instructions selector */}
                      {currentQuestion.answer_type === 'code' ? (
                        <div className="flex items-center gap-2">
                          {currentQuestion.score === null && (
                            <Select 
                              value={activeLang} 
                              onChange={e => setActiveLang(e.target.value)}
                              className="!py-1 !px-2.5 !text-[10px] !h-auto font-mono text-cyan-400 bg-slate-950/80 border-cyan-500/20"
                            >
                              <option value="TypeScript">TypeScript</option>
                              <option value="JavaScript">JavaScript</option>
                              <option value="Python">Python</option>
                              <option value="Java">Java</option>
                              <option value="C++">C++</option>
                              <option value="Go">Go</option>
                              <option value="Rust">Rust</option>
                            </Select>
                          )}
                          {!explanationText.trim() && codeTab === 'explanation' && currentQuestion.score === null && (
                            <button
                              type="button"
                              onClick={handleInsertStarTemplate}
                              className="text-[9px] font-bold text-cyan-400 hover:text-cyan-300 transition-colors uppercase tracking-widest font-mono flex items-center gap-1 bg-cyan-950/40 border border-cyan-500/20 px-2 py-0.5 rounded no-min"
                            >
                              <span>⚡ STAR Template</span>
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="text-[9px] text-slate-400 font-mono uppercase">
                          Standard Text Mode
                        </div>
                      )}
                    </div>

                    {/* IDE Mockup style for coding questions */}
                    {currentQuestion.answer_type === 'code' && codeTab === 'code' ? (
                      <div className="flex flex-col border border-white/10 focus-within:border-cyan-500/50 focus-within:ring-1 focus-within:ring-cyan-500/30 rounded-xl overflow-hidden bg-slate-950/80 transition-all">
                        {/* IDE Editor header bar mockup */}
                        <div className="bg-slate-900/60 border-b border-white/5 px-4 py-2 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1 mr-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                              <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
                            </div>
                            <div className="bg-slate-950/80 border-t border-r border-l border-white/5 px-3 py-1 text-slate-300 font-mono text-[10px] flex items-center gap-1.5 rounded-t-md">
                              <Code className="w-3 h-3 text-cyan-400" />
                              <span>solution.{activeLang === 'Python' ? 'py' : activeLang === 'Go' ? 'go' : activeLang === 'Rust' ? 'rs' : 'ts'}</span>
                            </div>
                          </div>
                          <span className="text-[9px] font-mono text-slate-600">IDE Preview</span>
                        </div>

                        {/* Code body workspace */}
                        <div className="flex font-mono text-xs leading-normal">
                          {/* Left Line Number strip */}
                          <div className="bg-slate-950/60 text-slate-700 text-right pr-3 pl-3 py-4 select-none border-r border-white/5 flex-shrink-0 flex flex-col font-bold">
                            {Array.from({ length: Math.max(10, userAnswer.split('\n').length) }, (_, i) => (
                              <span key={i} className="h-5">{i + 1}</span>
                            ))}
                          </div>
                          
                          {/* Textarea editor */}
                          <div className="flex-1 relative">
                            <textarea
                              ref={textareaRef}
                              value={userAnswer}
                              disabled={submitting || currentQuestion.score !== null || isTimerPaused}
                              onChange={(e) => setUserAnswer(e.target.value)}
                              onInput={handleTextareaInput}
                              onKeyDown={handleKeyDown}
                              aria-labelledby="workspace-title"
                              placeholder={`// Type your programming code answer here in ${activeLang}...\n\nfunction solve() {\n  // write code\n}`}
                              className="w-full bg-transparent border-none outline-none focus:ring-0 text-cyan-100 p-4 font-mono text-xs leading-5 resize-none min-h-[220px]"
                            />
                            
                            {/* Lock overlay if graded */}
                            {currentQuestion.score !== null && (
                              <div className="absolute inset-0 bg-slate-950/30 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
                                <span className="bg-slate-900/90 border border-white/10 text-slate-400 rounded-lg px-3 py-1.5 text-[10px] font-mono flex items-center gap-1.5">
                                  <span>🔒 GRADED & LOCKED</span>
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* IDE Editor status bar mockup */}
                        <div className="bg-slate-950 border-t border-white/5 px-4 py-1.5 flex items-center justify-between text-[9px] text-slate-500 font-mono">
                          <div>✔ Telemetry Connected • Language: {activeLang}</div>
                          <div>UTF-8 • Ln {userAnswer.split('\n').length}, Col {userAnswer.length}</div>
                        </div>
                      </div>
                    ) : (
                      /* Simple Text editor or Explanation tab */
                      <div className="relative">
                        <Textarea
                          ref={textareaRef}
                          value={currentQuestion.answer_type === 'code' && codeTab === 'explanation' ? explanationText : userAnswer}
                          disabled={submitting || currentQuestion.score !== null || isTimerPaused}
                          onChange={(e) => {
                            if (currentQuestion.answer_type === 'code' && codeTab === 'explanation') {
                              setExplanationText(e.target.value);
                            } else {
                              setUserAnswer(e.target.value);
                            }
                          }}
                          onInput={handleTextareaInput}
                          onKeyDown={handleKeyDown}
                          aria-labelledby="workspace-title"
                          placeholder={
                            currentQuestion.answer_type === 'code' && codeTab === 'explanation'
                              ? "Describe the design constraints, time complexity analysis, or STAR logic checkpoints for your solution..."
                              : "Formulate your response here. Aim to be detailed. Explain your design steps or STAR story checkpoint..."
                          }
                        />
                        
                        {/* Lock overlay if graded */}
                        {currentQuestion.score !== null && (
                          <div className="absolute inset-0 bg-slate-950/20 backdrop-blur-[1px] rounded-xl flex items-center justify-center pointer-events-none">
                            <span className="bg-slate-900/90 border border-white/10 text-slate-400 rounded-lg px-3 py-1.5 text-[10px] font-mono flex items-center gap-1.5">
                              <span>🔒 GRADED & LOCKED</span>
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Submission and Character count info */}
                    {currentQuestion.score === null && (
                      <div className="flex flex-col space-y-3 pt-2.5 border-t border-white/[0.03]">
                        {/* Word count progress bar indicator */}
                        {userAnswer.trim().length > 0 && currentQuestion.answer_type !== 'code' && (
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-[9px] text-slate-500 font-mono">
                              <span>WORD LENGTH SUITABILITY INDICATOR</span>
                              <span>{getWordCount(userAnswer)} / 350 WORDS TARGET</span>
                            </div>
                            <div className="h-1 w-full bg-slate-950 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all duration-300 ${
                                  getWordCount(userAnswer) < 80 
                                    ? 'bg-amber-500' 
                                    : getWordCount(userAnswer) <= 350 
                                      ? 'bg-cyan-500' 
                                      : 'bg-indigo-500'
                                }`}
                                style={{ width: `${Math.min(100, (getWordCount(userAnswer) / 350) * 100)}%` }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] text-slate-500 font-mono">
                              {getWordCount(codeTab === 'explanation' && currentQuestion.answer_type === 'code' ? explanationText : userAnswer)} WORDS / {
                                (codeTab === 'explanation' && currentQuestion.answer_type === 'code' ? explanationText : userAnswer).length
                              } CHARS
                            </span>
                            {userAnswer.trim().length > 0 && (
                              <span className={`text-[10px] font-mono font-medium ${getAnswerLengthTip(userAnswer).color}`}>
                                ({getAnswerLengthTip(userAnswer).label})
                              </span>
                            )}
                          </div>
                          
                          <Button
                            onClick={handleSubmitAnswer}
                            variant="primary"
                            disabled={submitting || isTimerPaused || !(codeTab === 'explanation' && currentQuestion.answer_type === 'code' ? explanationText : userAnswer).trim()}
                            className="px-6 gap-1.5 shadow-lg shadow-cyan-950/30"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Submit Answer</span>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Question level evaluation feedback cards */}
                  <AnimatePresence>
                    {currentQuestion.score !== null && (
                      <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-card rounded-2xl p-6 border-white/[0.04] space-y-6 relative overflow-hidden"
                      >
                        <div className="hud-corner hud-corner-tl" />
                        
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-white/5 pb-4 gap-4">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-cyan-400" />
                            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Coach Evaluation Checkpoints</h4>
                          </div>
                          
                          <div className="flex items-center gap-4">
                            {/* Computed confidence score */}
                            <div className="text-right border-r border-white/5 pr-4">
                              <div className="text-[9px] font-mono text-slate-500">CONFIDENCE</div>
                              <div className="text-xs font-bold font-mono text-violet-400">
                                {Math.round((currentQuestion.score || 0) * 0.85 + 15)}%
                              </div>
                            </div>
                            
                            <div className="text-right">
                              <div className="text-[10px] font-mono text-slate-500">QUESTION SCORE</div>
                              <div className="text-xl font-bold text-gradient-cyan font-mono">{currentQuestion.score}/100</div>
                            </div>
                          </div>
                        </div>

                        {/* Coach review summary */}
                        <div className="space-y-1.5">
                          <div className="text-[9px] font-mono text-slate-500 uppercase font-bold tracking-wider">Evaluation debrief</div>
                          <p className="text-xs text-slate-300 leading-relaxed font-sans">
                            {currentQuestion.feedback}
                          </p>
                        </div>

                        {/* Ideal answer highlights */}
                        {currentQuestion.expected_answer && (
                          <div className="p-4 rounded-xl border border-cyan-500/10 bg-slate-950/40 space-y-1.5">
                            <div className="text-[9px] font-mono font-bold text-cyan-300 uppercase tracking-widest flex items-center gap-1">
                              <Info className="w-3.5 h-3.5" />
                              <span>Ideal Answer Highlights & Expectations</span>
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed font-sans italic">
                              {currentQuestion.expected_answer}
                            </p>
                          </div>
                        )}

                        {/* Strengths & Improvements */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl border border-emerald-500/10 bg-emerald-500/[0.02]">
                            <div className="text-[9px] font-mono font-bold text-emerald-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              <span>Strengths</span>
                            </div>
                            <ul className="space-y-1.5 text-xs text-slate-300">
                              {(currentQuestion.strengths || []).map((s, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <span className="text-emerald-500 font-bold">✓</span>
                                  <span className="leading-relaxed">{s}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="p-4 rounded-xl border border-amber-500/10 bg-amber-500/[0.02]">
                            <div className="text-[9px] font-mono font-bold text-amber-400 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              <span>Improvements</span>
                            </div>
                            <ul className="space-y-1.5 text-xs text-slate-300">
                              {(currentQuestion.improvements || []).map((imp, i) => (
                                <li key={i} className="flex items-start gap-1.5">
                                  <span className="text-amber-500 font-bold">✦</span>
                                  <span className="leading-relaxed">{imp}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        {/* Follow-up Question suggestion */}
                        {currentQuestion.follow_up_question && (
                          <div className="p-4 rounded-xl border border-cyan-500/10 bg-cyan-500/[0.02] flex items-start gap-3">
                            <HelpCircle className="w-5 h-5 text-cyan-400 mt-0.5 flex-shrink-0" />
                            <div>
                              <div className="text-[10px] font-mono text-cyan-300 uppercase font-bold tracking-wider">Recommended Follow-up Question</div>
                              <p className="text-xs text-slate-300 leading-relaxed mt-1 font-sans">
                                {currentQuestion.follow_up_question}
                              </p>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Inline Error display */}
                  {error && (
                    <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/5 flex items-start gap-3">
                      <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-red-400">Evaluation Submission Failed</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{error}</div>
                      </div>
                    </div>
                  )}

                  {/* Previous/Next questions navigation buttons */}
                  <div className="flex items-center justify-between gap-4">
                    <button
                      disabled={currentIdx === 0 || submitting || isTimerPaused}
                      onClick={() => setCurrentIdx(prev => prev - 1)}
                      className="px-4.5 py-2.5 border border-white/5 bg-slate-900/50 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors disabled:opacity-20 no-min"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Previous Question</span>
                    </button>

                    <button
                      disabled={currentIdx === questions.length - 1 || submitting || isTimerPaused}
                      onClick={() => setCurrentIdx(prev => prev + 1)}
                      className="px-4.5 py-2.5 border border-white/5 bg-slate-900/50 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors disabled:opacity-20 no-min"
                    >
                      <span>Next Question</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                </motion.div>
              ) : (
                <div className="text-center py-12">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto text-cyan-400" />
                  <span className="text-xs text-slate-500 mt-2 block font-mono">Initializing mock practice session workspace...</span>
                </div>
              )}
            </AnimatePresence>
          )}
        </div>

      </div>
    </div>
  );
}
