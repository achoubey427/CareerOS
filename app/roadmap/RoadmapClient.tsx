'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';

interface TaskResource {
  title: string;
  provider: string;
  type: 'course' | 'article' | 'documentation' | 'video' | 'book' | 'other';
}

interface RoadmapTask {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  completed_at: string | null;
  priority: 'high' | 'medium' | 'low';
  estimated_time: string;
  related_skills: string[];
  resources: TaskResource[];
  notes: string;
}

interface RoadmapMilestone {
  id: string;
  title: string;
  progress: number;
  type: string;
  estimated_time: string;
  tasks: RoadmapTask[];
}

interface RoadmapPhase {
  id: string;
  title: string;
  progress: number;
  milestones: RoadmapMilestone[];
}

interface RoadmapJSON {
  schema_version: number;
  metadata: {
    generated_at: string;
    model: string;
    resume_score: number | null;
    ats_score: number | null;
    career_readiness: number | null;
    resume_analysis_id: string | null;
    job_match_id: string | null;
  };
  goal: string;
  phases: RoadmapPhase[];
}

interface RoadmapRow {
  id: string;
  user_id: string;
  target_role: string;
  title: string;
  roadmap_json: RoadmapJSON;
  progress_percentage: number;
  version: number;
  is_active: boolean;
  status: 'draft' | 'active' | 'completed' | 'archived';
  generated_reason: string | null;
  created_at: string;
  updated_at: string;
}

interface Skill {
  id: string;
  name: string;
  level: number;
  category: string;
  is_recommended: boolean;
}

interface RoadmapClientProps {
  initialRoadmap: RoadmapRow | null;
  latestResumeAnalysis: any | null;
  latestJobMatch: any | null;
  initialSkills: Skill[];
}

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export default function RoadmapClient({
  initialRoadmap,
  latestResumeAnalysis,
  latestJobMatch,
  initialSkills
}: RoadmapClientProps) {
  const router = useRouter();

  // Primary states bound to database rows
  const [roadmap, setRoadmap] = useState<RoadmapRow | null>(initialRoadmap);
  const [skills, setSkills] = useState<Skill[]>(initialSkills);

  // UI operation states
  const [generating, setGenerating] = useState(false);
  const [generatingStep, setGeneratingStep] = useState('');
  const [targetRoleInput, setTargetRoleInput] = useState(latestJobMatch?.job_title || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [showScrollWidget, setShowScrollWidget] = useState(false);
  const [hideBanners, setHideBanners] = useState(false);

  // Accordion toggle states
  const [expandedPhases, setExpandedPhases] = useState<Record<string, boolean>>({});
  const [expandedMilestones, setExpandedMilestones] = useState<Record<string, boolean>>({});

  // Custom Notifications & Confirm Modals
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [skillModal, setSkillModal] = useState<{ isOpen: boolean; skillName: string; taskId: string }>({
    isOpen: false,
    skillName: '',
    taskId: ''
  });

  // Initialize accordions to be expanded for Phase 1 on mount
  useEffect(() => {
    if (roadmap?.roadmap_json?.phases) {
      const phases = roadmap.roadmap_json.phases;
      const initialPhaseToggles: Record<string, boolean> = {};
      const initialMilestoneToggles: Record<string, boolean> = {};

      phases.forEach((p, idx) => {
        initialPhaseToggles[p.id] = idx === 0; // expand first phase
        p.milestones.forEach((m, mIdx) => {
          initialMilestoneToggles[m.id] = idx === 0 && mIdx === 0; // expand first milestone of first phase
        });
      });

      setExpandedPhases(initialPhaseToggles);
      setExpandedMilestones(initialMilestoneToggles);
    }
  }, [roadmap]);

  const togglePhase = (id: string) => {
    setExpandedPhases(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleMilestone = (id: string) => {
    setExpandedMilestones(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Toast adder helper
  const addToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4500);
  };

  // Scroll spy for Floating Widget
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollWidget(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Check if a newer Resume Analysis or ATS Job Match is available
  const isResumeAnalysisNewer =
    roadmap &&
    latestResumeAnalysis &&
    new Date(latestResumeAnalysis.analyzed_at || latestResumeAnalysis.updated_at).getTime() >
      new Date(roadmap.created_at).getTime();

  const isJobMatchNewer =
    roadmap &&
    latestJobMatch &&
    new Date(latestJobMatch.created_at).getTime() > new Date(roadmap.created_at).getTime();

  // Local progress calculations for optimistic updates
  const localRecalculateProgress = (roadmapJSON: RoadmapJSON) => {
    let totalPhases = roadmapJSON.phases.length;
    let sumPhaseProgress = 0;

    for (let p = 0; p < totalPhases; p++) {
      const phase = roadmapJSON.phases[p];
      let totalMilestones = phase.milestones.length;
      let sumMilestoneProgress = 0;

      for (let m = 0; m < totalMilestones; m++) {
        const milestone = phase.milestones[m];
        let totalTasks = milestone.tasks.length;
        let completedTasks = milestone.tasks.filter((t) => t.completed).length;

        milestone.progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 100;
        sumMilestoneProgress += milestone.progress;
      }

      phase.progress = totalMilestones > 0 ? Math.round(sumMilestoneProgress / totalMilestones) : 100;
      sumPhaseProgress += phase.progress;
    }
  };

  /**
   * Generates or Regenerates a career roadmap
   */
  const handleGenerateRoadmap = async (regenPhaseId?: string) => {
    setGenerating(true);
    setGeneratingStep(regenPhaseId ? 'Regenerating target phase...' : 'Connecting to Gemini AI Engine...');

    try {
      const roleToGenerate = regenPhaseId ? roadmap?.target_role : targetRoleInput;
      if (!roleToGenerate || roleToGenerate.trim() === '') {
        throw new Error('Please specify a target role.');
      }

      const response = await fetch('/api/roadmap/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_role: roleToGenerate,
          generated_reason: regenPhaseId ? 'Phase updated' : 'Initial AI Career Roadmap creation',
          phase_id: regenPhaseId
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Roadmap generation failed.');
      }

      setRoadmap(result.roadmap);
      addToast(
        regenPhaseId ? 'Roadmap phase regenerated successfully!' : 'AI Career Roadmap generated successfully!',
        'success'
      );

      // Force refresh Server components/data
      router.refresh();
    } catch (err: any) {
      console.error(err);
      addToast(err.message || 'Generation failed.', 'error');
    } finally {
      setGenerating(false);
      setGeneratingStep('');
    }
  };

  /**
   * Toggles task checkbox using Optimistic UI state updates
   */
  const handleToggleTask = async (taskId: string, currentCompleted: boolean) => {
    if (!roadmap) return;

    // 1. Snapshot previous state for potential rollback
    const previousRoadmapState = JSON.parse(JSON.stringify(roadmap)) as RoadmapRow;
    const nextCompleted = !currentCompleted;

    // 2. Perform optimistic update locally
    const clonedRoadmapJSON = JSON.parse(JSON.stringify(roadmap.roadmap_json)) as RoadmapJSON;
    let targetTask: RoadmapTask | null = null;

    for (const phase of clonedRoadmapJSON.phases) {
      for (const milestone of phase.milestones) {
        for (const task of milestone.tasks) {
          if (task.id === taskId) {
            task.completed = nextCompleted;
            task.completed_at = nextCompleted ? new Date().toISOString() : null;
            targetTask = task;
            break;
          }
        }
      }
    }

    if (!targetTask) return;

    // Recalculate local progress metrics
    localRecalculateProgress(clonedRoadmapJSON);
    const overallProgress =
      clonedRoadmapJSON.phases.reduce((sum, p) => sum + p.progress, 0) / clonedRoadmapJSON.phases.length;
    const progressInt = Math.min(100, Math.max(0, Math.round(overallProgress)));

    const optimisticallyUpdatedRoadmap: RoadmapRow = {
      ...roadmap,
      roadmap_json: clonedRoadmapJSON,
      progress_percentage: progressInt,
      updated_at: new Date().toISOString() // temporary timestamp simulation
    };

    setRoadmap(optimisticallyUpdatedRoadmap);
    addToast(nextCompleted ? 'Task completed! ✅' : 'Task incomplete.', 'info');

    // 3. Make PATCH request to backend
    try {
      const response = await fetch('/api/roadmap/task', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId,
          completed: nextCompleted,
          updatedAt: roadmap.updated_at // optimistic concurrency token check
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update task.');
      }

      // Update state with confirmed DB row
      setRoadmap(result.roadmap);

      // Trigger Skill Galaxy promotion check if task has related skills and was marked complete
      if (nextCompleted && targetTask.related_skills && targetTask.related_skills.length > 0) {
        setSkillModal({
          isOpen: true,
          skillName: targetTask.related_skills[0],
          taskId
        });
      }

      router.refresh();
    } catch (err: any) {
      console.error(err);
      // Rollback UI
      setRoadmap(previousRoadmapState);
      addToast(err.message || 'Failed to save progress. Task reverted.', 'error');
    }
  };

  /**
   * Promotes or claims a skill in the Skill Galaxy
   */
  const handleConfirmSkillGalaxy = async () => {
    const { skillName } = skillModal;
    setSkillModal({ isOpen: false, skillName: '', taskId: '' });

    try {
      const existingSkill = skills.find(s => s.name.toLowerCase() === skillName.toLowerCase());
      const currentLevel = existingSkill ? existingSkill.level : 0;
      const targetLevel = Math.min(100, currentLevel + 10); // boost level by 10

      // Match category lookup
      const getCategoryForSkill = (name: string): string => {
        const lower = name.toLowerCase();
        if (['react', 'next.js', 'nextjs', 'vue', 'angular', 'svelte', 'express', 'django', 'laravel'].some(k => lower.includes(k))) return 'framework';
        if (['javascript', 'typescript', 'python', 'java', 'go', 'rust', 'c++', 'ruby', 'sql'].some(k => lower.includes(k))) return 'language';
        if (['postgresql', 'postgres', 'mongodb', 'mysql', 'redis', 'dynamodb', 'sqlite'].some(k => lower.includes(k))) return 'database';
        if (['aws', 'azure', 'gcp', 'kubernetes', 'docker', 'terraform', 'cloud'].some(k => lower.includes(k))) return 'cloud';
        if (['git', 'github', 'webpack', 'vite', 'npm', 'figma', 'postman'].some(k => lower.includes(k))) return 'tool';
        if (['communication', 'teamwork', 'problem solving', 'management'].some(k => lower.includes(k))) return 'soft_skill';
        if (['leadership', 'agile', 'scrum', 'mentoring'].some(k => lower.includes(k))) return 'leadership';
        return 'tool';
      };

      const category = existingSkill ? existingSkill.category : getCategoryForSkill(skillName);

      const response = await fetch('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: skillName,
          level: targetLevel,
          category,
          skill_source: 'manual',
          is_recommended: false
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update Skill Galaxy.');
      }

      // Update skills state locally
      if (existingSkill) {
        setSkills(prev => prev.map(s => s.id === result.data.id ? result.data : s));
      } else {
        setSkills(prev => [...prev, result.data]);
      }

      addToast(`Skill "${skillName}" upgraded successfully in your Skill Galaxy! 🪐`, 'success');
      router.refresh();
    } catch (err: any) {
      console.error(err);
      addToast(err.message || 'Failed to update skill.', 'error');
    }
  };

  // Helper variables for radial progress ring
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const progressPercent = roadmap ? roadmap.progress_percentage : 0;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'course': return '🎓';
      case 'article': return '📄';
      case 'documentation': return '🛠️';
      case 'video': return '🎥';
      case 'book': return '📖';
      default: return '🔗';
    }
  };

  return (
    <div className="min-h-screen bg-space text-white select-none relative pb-24">
      {/* Cyber Grid Background */}
      <div className="fixed inset-0 cyber-grid-animated opacity-15 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,rgba(6,182,212,0.06),transparent)] pointer-events-none" />

      {/* Top Header Controls (Preview controls removed for production clean look) */}
      <div className="sticky top-0 z-50 bg-slate-950/80 border-b border-white/[0.08] backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="flex items-center gap-2 text-xs text-slate-400 hover:text-cyan-400 transition-colors">
              <span>← Back to Dashboard</span>
            </Link>
            <span className="text-slate-600">|</span>
            <span className="text-xs font-mono text-cyan-400 uppercase">AI Career Roadmap</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 glass rounded-full px-3 py-1.5 border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            <span className="text-xs text-slate-400 font-mono">ROADMAP ONLINE</span>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-6 py-10 relative z-10 space-y-8">
        {/* Dynamic New-Audit Warnings */}
        {!hideBanners && roadmap && (isResumeAnalysisNewer || isJobMatchNewer) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-violet-500/30 p-4 bg-violet-950/20 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <span className="text-xl">⚠️</span>
              <p className="text-xs sm:text-sm text-violet-300 font-medium">
                {isResumeAnalysisNewer
                  ? 'A newer resume analysis is available. Regenerate your roadmap to reflect updated skills.'
                  : 'A newer job match analysis is available. Regenerate your roadmap to reflect updated skills.'}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={() => handleGenerateRoadmap()}
                className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white transition-all shadow-[0_0_12px_rgba(139,92,246,0.3)]"
              >
                Regenerate
              </button>
              <button
                onClick={() => setHideBanners(true)}
                className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-xs text-slate-400 hover:text-white transition-all"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {generating ? (
            <motion.div
              key="generating-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              {/* Shimmer skeleton */}
              <div className="glass-card rounded-3xl p-8 border-white/5 relative overflow-hidden bg-slate-950/40 animate-pulse">
                <div className="h-4 bg-white/10 rounded w-1/4 mb-3" />
                <div className="h-8 bg-white/10 rounded w-2/3 mb-4" />
                <div className="h-4 bg-white/10 rounded w-1/2" />
              </div>

              <div className="glass-card rounded-2xl p-6 border-white/5 relative overflow-hidden bg-slate-950/20 animate-pulse">
                <div className="flex items-center justify-between mb-4">
                  <div className="h-4 bg-white/10 rounded w-1/5" />
                  <div className="h-4 bg-white/10 rounded w-1/12" />
                </div>
                <div className="h-3 bg-white/10 rounded-full w-full mb-6" />
                <div className="grid grid-cols-3 gap-4">
                  <div className="h-10 bg-white/10 rounded" />
                  <div className="h-10 bg-white/10 rounded" />
                  <div className="h-10 bg-white/10 rounded" />
                </div>
              </div>
            </motion.div>
          ) : roadmap ? (
            <motion.div
              key="active-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              {/* 1. HERO SECTION */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Main Hero Summary Card */}
                <div className="lg:col-span-8 glass-card rounded-3xl p-8 border-cyan-500/10 relative overflow-hidden bg-slate-950/40 flex flex-col justify-between">
                  <div className="hud-corner hud-corner-tl" />
                  <div className="hud-corner hud-corner-tr" />
                  
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-2 glass rounded-full px-3 py-1 border border-cyan-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                      <span className="text-[10px] text-cyan-300 font-mono tracking-wider font-bold">AI GENERATED ROADMAP v{roadmap.version}</span>
                    </div>
                    <h1 className="font-display font-black text-3xl sm:text-4xl text-white">
                      Target Role:{' '}
                      <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
                        {roadmap.target_role}
                      </span>
                    </h1>
                    {roadmap.generated_reason && (
                      <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                        {roadmap.generated_reason}
                      </p>
                    )}
                  </div>

                  {/* Metadata snapshots badges */}
                  <div className="flex flex-wrap items-center gap-2 pt-6 text-[10px] font-mono text-slate-500 border-t border-white/5 mt-6">
                    <span className="px-2 py-1 rounded bg-white/5 border border-white/5">Model: {roadmap.roadmap_json.metadata.model}</span>
                    {roadmap.roadmap_json.metadata.resume_score && (
                      <span className="px-2 py-1 rounded bg-white/5 border border-white/5">Resume Score: {roadmap.roadmap_json.metadata.resume_score}/100</span>
                    )}
                    {roadmap.roadmap_json.metadata.ats_score && (
                      <span className="px-2 py-1 rounded bg-white/5 border border-white/5">ATS Align: {roadmap.roadmap_json.metadata.ats_score}%</span>
                    )}
                    {roadmap.roadmap_json.metadata.career_readiness && (
                      <span className="px-2 py-1 rounded bg-white/5 border border-white/5">Readiness: {roadmap.roadmap_json.metadata.career_readiness}%</span>
                    )}
                    <span className="px-2 py-1 rounded bg-white/5 border border-white/5">
                      Generated: {new Date(roadmap.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Focus Card inside Hero */}
                <div className="lg:col-span-4 glass-card rounded-3xl p-6 border-violet-500/20 relative overflow-hidden bg-slate-950/30 flex flex-col justify-between">
                  <div className="hud-corner hud-corner-tr" style={{ borderColor: 'rgba(139, 92, 246, 0.4)' }} />
                  <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(139, 92, 246, 0.4)' }} />
                  
                  <div className="space-y-3">
                    <div className="text-[10px] font-mono font-bold text-violet-400 uppercase tracking-widest">
                      🎯 Current Focus
                    </div>
                    {/* Find first incomplete milestone and display it */}
                    {(() => {
                      const firstIncompletePhase = roadmap.roadmap_json.phases.find(p => p.progress < 100);
                      const firstIncompleteMilestone = firstIncompletePhase?.milestones.find(m => m.progress < 100);
                      const firstIncompleteTask = firstIncompleteMilestone?.tasks.find(t => !t.completed);

                      return (
                        <>
                          <h3 className="font-bold text-sm text-white leading-snug">
                            {firstIncompleteMilestone?.title || 'Roadmap Completed! 🎉'}
                          </h3>
                          <p className="text-[11px] text-slate-400 leading-relaxed">
                            {firstIncompleteTask ? (
                              <span>Next task: <strong className="text-violet-300 font-medium">{firstIncompleteTask.title}</strong></span>
                            ) : (
                              'Keep exploring new concepts to improve!'
                            )}
                          </p>
                        </>
                      );
                    })()}
                  </div>

                  <div className="space-y-2 mt-4 pt-3 border-t border-white/5">
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-500">Weekly Goal:</span>
                      <span className="text-violet-400 font-bold">Complete Current Phase</span>
                    </div>
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="text-slate-500">Roadmap Progress:</span>
                      <span className="text-slate-300">{progressPercent}% complete</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. DASHBOARD LAYOUT GRID */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Circular Progress Card */}
                <div className="glass-card rounded-2xl p-6 border-white/[0.04] relative overflow-hidden bg-slate-950/20 flex flex-col sm:flex-row items-center gap-6">
                  <div className="hud-corner hud-corner-tl" />
                  <div className="hud-corner hud-corner-br" />

                  {/* Circular Progress Ring */}
                  <div className="relative w-28 h-28 flex-shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle
                        cx="56"
                        cy="56"
                        r={radius}
                        className="stroke-white/5 fill-transparent"
                        strokeWidth="8"
                      />
                      <circle
                        cx="56"
                        cy="56"
                        r={radius}
                        className="stroke-cyan-500/10 fill-transparent"
                        strokeWidth="12"
                      />
                      <circle
                        cx="56"
                        cy="56"
                        r={radius}
                        className="fill-transparent transition-all duration-1000 ease-out"
                        strokeWidth="8"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        stroke="url(#progressGradient)"
                      />
                      <defs>
                        <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#06b6d4" />
                          <stop offset="50%" stopColor="#3b82f6" />
                          <stop offset="100%" stopColor="#8b5cf6" />
                        </linearGradient>
                      </defs>
                    </svg>
                    
                    <div className="absolute text-center">
                      <span className="text-2xl font-black font-display bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">
                        {progressPercent}%
                      </span>
                      <span className="block text-[8px] font-mono text-slate-500 uppercase tracking-widest">Done</span>
                    </div>
                  </div>

                  {/* Stats list */}
                  <div className="flex-1 space-y-4 w-full">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Roadmap Status</span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {progressPercent === 100 ? 'Fully Completed!' : 'Active Path'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center bg-white/[0.01] border border-white/5 rounded-xl p-2.5">
                      <div>
                        <div className="text-sm font-bold text-white font-mono">
                          {roadmap.roadmap_json.phases.length}
                        </div>
                        <div className="text-[9px] text-slate-500 uppercase">Phases</div>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white font-mono">
                          {roadmap.roadmap_json.phases.reduce((sum, p) => sum + p.milestones.filter(m => m.progress === 100).length, 0)} / {roadmap.roadmap_json.phases.reduce((sum, p) => sum + p.milestones.length, 0)}
                        </div>
                        <div className="text-[9px] text-slate-500 uppercase">Milestones</div>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white font-mono">
                          {roadmap.roadmap_json.phases.reduce((sum, p) => sum + p.milestones.reduce((s, m) => s + m.tasks.filter(t => t.completed).length, 0), 0)} / {roadmap.roadmap_json.phases.reduce((sum, p) => sum + p.milestones.reduce((s, m) => s + m.tasks.length, 0), 0)}
                        </div>
                        <div className="text-[9px] text-slate-500 uppercase">Tasks</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recommendation Card */}
                <div className="glass-card rounded-2xl p-6 border-pink-500/10 relative overflow-hidden bg-slate-950/20 flex flex-col justify-between">
                  <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(244,63,94,0.4)' }} />
                  <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(244,63,94,0.4)' }} />
                  
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">🚀 Weekly Action Plan</h3>
                      <span className="text-[9px] font-mono text-pink-400 bg-pink-950/30 border border-pink-500/20 px-2 py-0.5 rounded-full font-bold">ACTIVE PROGRESS</span>
                    </div>
                    {(() => {
                      const firstIncompletePhase = roadmap.roadmap_json.phases.find(p => p.progress < 100);
                      const firstIncompleteMilestone = firstIncompletePhase?.milestones.find(m => m.progress < 100);
                      const firstIncompleteTask = firstIncompleteMilestone?.tasks.find(t => !t.completed);

                      return (
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {firstIncompleteTask ? (
                            <span>Focus on completing <strong className="text-cyan-400 font-medium">&quot;{firstIncompleteTask.title}&quot;</strong> inside {firstIncompleteMilestone?.title} to boost your skills.</span>
                          ) : (
                            'You have completed all active roadmap tasks! Upload a new resume or add matching job requirements to generate v' + (roadmap.version + 1) + '.'
                          )}
                        </p>
                      );
                    })()}
                  </div>
                  
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 border-t border-white/5 pt-3 mt-4">
                    <span>Target: {roadmap.target_role}</span>
                    <span>Toggles Skill Galaxy confirmations</span>
                  </div>
                </div>
              </div>

              {/* 3. SEARCH & FILTERS (UI Logic Mocked) */}
              <div className="glass-card rounded-2xl p-4 border-white/[0.04] bg-slate-950/15 flex flex-col sm:flex-row items-center gap-3">
                <div className="relative w-full sm:w-80">
                  <span className="absolute left-3 top-2.5 text-slate-500 text-xs">🔍</span>
                  <input
                    type="text"
                    placeholder="Search tasks, milestones, or skills..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-950/60 border border-white/10 rounded-xl py-2 pl-9 pr-4 text-xs text-slate-300 focus:outline-none focus:border-cyan-500/40 transition-colors"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-center">
                  {[
                    { id: 'all', label: 'All Tasks' },
                    { id: 'high', label: '🔴 High Priority' },
                    { id: 'incomplete', label: '⏳ Incomplete' }
                  ].map(chip => (
                    <button
                      key={chip.id}
                      onClick={() => setSelectedFilter(chip.id)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all border ${
                        selectedFilter === chip.id
                          ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                          : 'bg-transparent text-slate-400 border-white/5 hover:border-white/10 hover:text-slate-300'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. TIMELINE & PHASES CARDS */}
              <div className="space-y-6">
                {roadmap.roadmap_json.phases.map((phase, pIdx) => {
                  const isPhaseExpanded = !!expandedPhases[phase.id];
                  return (
                    <div
                      key={phase.id}
                      className={`glass-card rounded-2xl overflow-hidden transition-all duration-300 border hover:shadow-[0_4px_25px_rgba(6,182,212,0.03)] hover:-translate-y-0.5 ${
                        isPhaseExpanded ? 'border-cyan-500/25 bg-slate-950/20' : 'border-white/5 bg-slate-950/5 hover:border-white/10'
                      }`}
                    >
                      {/* Phase Header */}
                      <div
                        onClick={() => togglePhase(phase.id)}
                        className="p-5 flex items-center justify-between cursor-pointer select-none bg-white/[0.01]"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono font-bold text-xs ${
                            phase.progress === 100 
                              ? 'bg-green-500/10 text-green-400 border border-green-500/20' 
                              : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                          }`}>
                            P{pIdx + 1}
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-semibold text-white text-sm sm:text-base truncate">{phase.title}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-24 bg-white/5 h-1.5 rounded-full overflow-hidden border border-white/5">
                                <div className="h-full bg-cyan-500 rounded-full" style={{ width: `${phase.progress}%` }} />
                              </div>
                              <span className="text-[9px] font-mono text-slate-500">{phase.progress}% Phase Progress</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-xs font-mono font-bold text-slate-400 bg-white/5 border border-white/5 px-2 py-0.5 rounded">
                            {phase.milestones.length} Milestones
                          </span>
                          {/* Phase Regeneration Option */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleGenerateRoadmap(phase.id);
                            }}
                            className="text-[9px] font-mono bg-violet-950/60 border border-violet-500/30 text-violet-400 hover:text-white px-2 py-0.5 rounded-full z-10 transition-colors mr-2"
                          >
                            Regen Phase
                          </button>
                          <span className="text-slate-500 text-xs">{isPhaseExpanded ? '▼' : '▶'}</span>
                        </div>
                      </div>

                      {/* Phase Milestones Accordions */}
                      <AnimatePresence initial={false}>
                        {isPhaseExpanded && (
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: 'auto' }}
                            exit={{ height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden border-t border-white/[0.04]"
                          >
                            <div className="p-5 pl-8 sm:pl-10 space-y-6">
                              {phase.milestones.map((milestone) => {
                                const isMilestoneExpanded = !!expandedMilestones[milestone.id];
                                return (
                                  <div
                                    key={milestone.id}
                                    className="border border-white/5 rounded-xl overflow-hidden bg-white/[0.01]"
                                  >
                                    <div
                                      onClick={() => toggleMilestone(milestone.id)}
                                      className="p-4 flex items-center justify-between bg-white/[0.01] hover:bg-white/[0.03] cursor-pointer select-none"
                                    >
                                      <div className="flex items-center gap-3">
                                        <span className="text-slate-400 text-xs">
                                          {milestone.type === 'learning' ? '📚' : '💼'}
                                        </span>
                                        <h4 className="font-semibold text-white text-xs sm:text-sm">{milestone.title}</h4>
                                      </div>

                                      <div className="flex items-center gap-3">
                                        <span className="text-[10px] font-mono text-slate-400">{milestone.estimated_time}</span>
                                        <span className="text-[10px] font-mono text-cyan-400 bg-cyan-950/40 border border-cyan-500/20 px-2 py-0.5 rounded-full font-bold">
                                          {milestone.progress}% Complete
                                        </span>
                                        <Link
                                          href={`/interview?milestone_id=${milestone.id}&role=${encodeURIComponent(roadmap?.target_role || 'Software Engineer')}&company=${encodeURIComponent(roadmap?.target_role === 'Software Engineer' ? 'Google' : 'CareerOS')}&difficulty=mid&focus=general`}
                                          onClick={(e) => e.stopPropagation()}
                                          className="px-2.5 py-1 rounded bg-pink-500/10 hover:bg-pink-500/25 border border-pink-500/20 text-pink-400 text-[9px] font-mono font-bold uppercase transition-all tracking-wider no-min z-10"
                                          title="Practice interview for this milestone"
                                        >
                                          Practice Interview
                                        </Link>
                                        <span className="text-slate-500 text-[10px]">{isMilestoneExpanded ? '▼' : '▶'}</span>
                                      </div>
                                    </div>

                                    {/* Milestone Tasks */}
                                    {isMilestoneExpanded && (
                                      <div className="p-4 pl-6 sm:pl-8 border-t border-white/[0.04] bg-slate-950/10 space-y-4">
                                        {milestone.tasks
                                          .filter(t => {
                                            if (selectedFilter === 'high') return t.priority === 'high';
                                            if (selectedFilter === 'incomplete') return !t.completed;
                                            return true;
                                          })
                                          .filter(t => {
                                            if (!searchQuery) return true;
                                            const q = searchQuery.toLowerCase();
                                            return t.title.toLowerCase().includes(q) ||
                                                   t.description.toLowerCase().includes(q) ||
                                                   t.related_skills.some(s => s.toLowerCase().includes(q));
                                          })
                                          .map((task) => (
                                            <div
                                              key={task.id}
                                              className={`p-4 rounded-xl border transition-all hover:scale-[1.005] hover:shadow-[0_2px_12px_rgba(0,0,0,0.2)] ${
                                                task.completed
                                                  ? 'border-green-500/20 bg-green-500/[0.02] shadow-[inset_0_0_12px_rgba(34,197,94,0.02)]'
                                                  : 'border-white/5 bg-white/[0.01] hover:bg-white/[0.02] hover:border-white/10'
                                              }`}
                                            >
                                              <div className="flex items-start gap-4">
                                                <div className="pt-0.5">
                                                  <div
                                                    onClick={() => handleToggleTask(task.id, task.completed)}
                                                    className={`w-5 h-5 rounded border flex items-center justify-center transition-all cursor-pointer ${
                                                      task.completed
                                                        ? 'bg-green-500/20 border-green-500/50 text-green-400 shadow-[0_0_8px_rgba(34,197,94,0.2)]'
                                                        : 'border-white/20 text-transparent hover:border-cyan-500/40'
                                                    }`}
                                                  >
                                                    {task.completed ? '✓' : ''}
                                                  </div>
                                                </div>

                                                <div className="min-w-0 flex-1 space-y-3">
                                                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                                    <h5 className={`font-semibold text-xs sm:text-sm ${
                                                      task.completed ? 'text-slate-400 line-through' : 'text-slate-200'
                                                    }`}>
                                                      {task.title}
                                                    </h5>
                                                    <div className="flex items-center gap-2">
                                                      <span className={`text-[8px] font-mono uppercase px-1.5 py-0.5 rounded font-bold ${
                                                        task.priority === 'high'
                                                          ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                                          : task.priority === 'medium'
                                                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                                          : 'bg-slate-500/10 text-slate-400 border border-slate-500/20'
                                                      }`}>
                                                        {task.priority}
                                                      </span>
                                                      <span className="text-[9px] font-mono text-slate-500">{task.estimated_time}</span>
                                                    </div>
                                                  </div>

                                                  <p className={`text-xs leading-relaxed ${task.completed ? 'text-slate-500' : 'text-slate-400'}`}>
                                                    {task.description}
                                                  </p>

                                                  {/* Resources */}
                                                  {task.resources && task.resources.length > 0 && (
                                                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/[0.03] mt-2">
                                                      <span className="text-[9px] font-mono text-slate-500">Resources:</span>
                                                      {task.resources.map((res, rIdx) => (
                                                        <span
                                                          key={rIdx}
                                                          className="inline-flex items-center gap-1.5 text-[9px] font-mono text-cyan-400 bg-cyan-950/20 border border-cyan-500/10 px-2 py-0.5 rounded hover:border-cyan-500/30 transition-all cursor-pointer"
                                                        >
                                                          <span>{getResourceIcon(res.type)}</span>
                                                          <span>{res.title}</span>
                                                          <span className="text-slate-600">({res.provider})</span>
                                                        </span>
                                                      ))}
                                                    </div>
                                                  )}

                                                  {/* Notes */}
                                                  {task.notes && (
                                                    <div className="text-[10px] text-slate-500 italic bg-white/[0.01] border-l-2 border-violet-500/30 pl-2.5 py-0.5 mt-2">
                                                      Note: {task.notes}
                                                    </div>
                                                  )}
                                                </div>
                                              </div>
                                            </div>
                                          ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center justify-center py-20"
            >
              {/* EMPTY STATE */}
              <div
                className="glass-card rounded-3xl border border-cyan-500/20 p-8 max-w-lg text-center relative overflow-hidden bg-slate-950/20 backdrop-blur-md"
                style={{ boxShadow: '0 30px 60px rgba(0,0,0,0.4)' }}
              >
                <div className="hud-corner hud-corner-tl" />
                <div className="hud-corner hud-corner-br" />
                
                <div className="w-16 h-16 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-3xl mx-auto mb-6">
                  🗺️
                </div>

                <h2 className="font-display font-bold text-xl sm:text-2xl text-white mb-3">
                  No Active Career Roadmap
                </h2>
                
                <p className="text-xs sm:text-sm text-slate-400 leading-relaxed mb-6">
                  Enter your target role below. We use your private resume, ATS job compatibility audits, and target skills to customize a dynamic phase-by-phase learning path.
                </p>

                <div className="space-y-4 mb-6">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Target role, e.g. DevOps Engineer"
                      value={targetRoleInput}
                      onChange={(e) => setTargetRoleInput(e.target.value)}
                      className="w-full bg-slate-950/80 border border-cyan-500/30 rounded-xl py-3 px-4 text-xs text-white focus:outline-none focus:border-cyan-400 focus:shadow-[0_0_12px_rgba(6,182,212,0.15)] transition-all font-mono"
                    />
                  </div>
                  
                  <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl text-left flex items-start gap-3">
                    <span className="text-cyan-400 pt-0.5 text-xs">✦</span>
                    <span className="text-slate-400 text-xs leading-relaxed">
                      Upload your resume in Profile settings to seed the analyzer score.
                    </span>
                  </div>
                  <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl text-left flex items-start gap-3">
                    <span className="text-cyan-400 pt-0.5 text-xs">✦</span>
                    <span className="text-slate-400 text-xs leading-relaxed">
                      Run ATS checks under Job Match Analyzer to scan for keyword gaps.
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleGenerateRoadmap()}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-xs font-bold text-white transition-all shadow-[0_0_20px_rgba(6,182,212,0.25)] border border-cyan-400/20 active:scale-95 duration-200"
                >
                  Generate Roadmap via Profile Context
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Floating scroll widget */}
      <AnimatePresence>
        {showScrollWidget && roadmap && !generating && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.9 }}
            onClick={scrollToTop}
            className="fixed bottom-6 right-6 z-40 bg-slate-900/90 border border-cyan-500/30 backdrop-blur rounded-full px-4 py-2.5 flex items-center gap-3 cursor-pointer shadow-[0_4px_20px_rgba(6,182,212,0.25)] hover:border-cyan-400 hover:scale-105 active:scale-95 transition-all text-xs font-mono font-bold text-cyan-400"
          >
            <span>🧭 Progress: {progressPercent}%</span>
            <span className="text-slate-500">|</span>
            <span className="text-cyan-300">Back to Top ↑</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Related Skill Confirmation Modal */}
      <AnimatePresence>
        {skillModal.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSkillModal({ isOpen: false, skillName: '', taskId: '' })}
              className="absolute inset-0 bg-space/80 backdrop-blur-sm"
            />
            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-slate-900 border border-violet-500/30 rounded-2xl p-6 shadow-2xl space-y-6"
            >
              <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(139,92,246,0.5)' }} />
              <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(139,92,246,0.5)' }} />
              
              <div className="text-center space-y-2">
                <span className="text-3xl">🪐</span>
                <h3 className="font-bold text-white text-base">Update Skill Galaxy</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  This completed task is related to <strong className="text-violet-400 font-semibold">{skillModal.skillName}</strong>. Would you like CareerOS to update your Skill Galaxy?
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleConfirmSkillGalaxy}
                  className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white transition-all shadow-[0_0_15px_rgba(139,92,246,0.25)] border border-violet-400/20"
                >
                  Update Skill
                </button>
                <button
                  onClick={() => setSkillModal({ isOpen: false, skillName: '', taskId: '' })}
                  className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-xs font-bold text-slate-400 hover:text-white transition-all"
                >
                  Not Now
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating custom toasts container */}
      <div className="fixed bottom-6 left-6 z-50 flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: -30, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -30, scale: 0.9 }}
              className={`pointer-events-auto px-4 py-3 rounded-xl border text-xs font-mono font-bold shadow-lg flex items-center gap-2.5 ${
                toast.type === 'success'
                  ? 'bg-green-950/90 border-green-500/30 text-green-400'
                  : toast.type === 'error'
                  ? 'bg-red-950/90 border-red-500/30 text-red-400'
                  : 'bg-cyan-950/90 border-cyan-500/30 text-cyan-400'
              }`}
            >
              <span>{toast.type === 'success' ? '✅' : toast.type === 'error' ? '❌' : 'ℹ️'}</span>
              <span>{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Global Processing Loader Overlay */}
      <AnimatePresence>
        {generating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-space/90 backdrop-blur-md z-50 flex flex-col items-center justify-center gap-4"
          >
            <svg className="w-12 h-12 animate-spin text-violet-500 mb-2" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <h2 className="text-xl font-bold font-display text-white">Roadmap Telemetry Active</h2>
            <p className="text-xs font-mono text-cyan-400 animate-pulse">{generatingStep}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
