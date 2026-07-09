'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowLeft, Search, Plus, List, Grid, Calendar, Award, 
  MapPin, Clock, ExternalLink, RefreshCw, AlertCircle, FileText, CheckCircle2, 
  Trash2, X, Sparkles, Send, CheckSquare, PlusCircle, Check, Briefcase, DollarSign
} from 'lucide-react';
import type { 
  Application, 
  ApplicationStatus, 
  EmploymentType, 
  TimelineEventType, 
  AIInsights,
  ApplicationEvent
} from '@/types/application';
import { APPLICATION_STATUSES, EMPLOYMENT_TYPES, getStatusStyle } from '@/types/application';

import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import Badge from '@/components/ui/Badge';

interface ApplicationsClientProps {
  initialApplications: Application[];
  jobMatches: any[];
  interviewSessions: any[];
  resumes: any[];
}

export default function ApplicationsClient({
  initialApplications,
  jobMatches,
  interviewSessions,
  resumes
}: ApplicationsClientProps) {
  const [applications, setApplications] = useState<Application[]>(initialApplications);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterLocation, setFilterLocation] = useState('');
  const [filterType, setFilterType] = useState<string>('');

  // Selected details modal
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [activeDetailsTab, setActiveDetailsTab] = useState<'general' | 'timeline' | 'interviews' | 'ai'>('general');

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New application form state
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [location, setLocation] = useState('');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Full-time');
  const [salaryRange, setSalaryRange] = useState('');
  const [status, setStatus] = useState<ApplicationStatus>('Wishlist');
  const [appliedAt, setAppliedAt] = useState('');
  const [linkedMatchId, setLinkedMatchId] = useState('');
  const [linkedResumeId, setLinkedResumeId] = useState('');
  const [linkedInterviewIds, setLinkedInterviewIds] = useState<string[]>([]);
  const [notes, setNotes] = useState('');

  // New task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskType, setTaskType] = useState<TimelineEventType>('task');
  const [taskDue, setTaskDue] = useState('');
  const [addingTask, setAddingTask] = useState(false);

  // AI loading state
  const [generatingAI, setGeneratingAI] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Helper: auto-populate when linking an ATS Match
  const handleLinkMatchChange = (matchId: string) => {
    setLinkedMatchId(matchId);
    if (!matchId) return;
    const match = jobMatches.find(m => m.id === matchId);
    if (match) {
      setCompanyName(match.company_name);
      setJobTitle(match.job_title);
      setJobDescription(match.job_description);
    }
  };

  // 1. Filtered applications list
  const filteredApps = useMemo(() => {
    return applications.filter(app => {
      const matchesSearch = 
        app.company_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.job_title.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus = filterStatus ? app.status === filterStatus : true;
      
      const matchesLocation = filterLocation 
        ? (app.location || '').toLowerCase().includes(filterLocation.toLowerCase()) 
        : true;
      
      const matchesType = filterType ? app.employment_type === filterType : true;

      return matchesSearch && matchesStatus && matchesLocation && matchesType;
    });
  }, [applications, searchQuery, filterStatus, filterLocation, filterType]);

  // 2. Computed Analytics Funnels (from approved checklist)
  const analytics = useMemo(() => {
    const total = applications.length;
    if (total === 0) {
      return { total: 0, responseRate: 0, interviewRate: 0, offerRate: 0, avgAts: 0, avgInterview: 0 };
    }

    // Response: Moved past Applied or saved (i.e. OA, Interview, Offer, Accepted, Rejected, Withdrawn)
    const responseCount = applications.filter(app => 
      !['Wishlist', 'Preparing', 'Applied'].includes(app.status)
    ).length;

    // Interview: Reached Interview stage
    const interviewCount = applications.filter(app => 
      ['Interview', 'Offer', 'Accepted'].includes(app.status)
    ).length;

    // Offer: Reached Offer or Accepted stage
    const offerCount = applications.filter(app => 
      ['Offer', 'Accepted'].includes(app.status)
    ).length;

    // Avg ATS: Reused ATS match scores
    const appsWithMatch = applications.filter(app => app.job_match?.match_score);
    const avgAts = appsWithMatch.length > 0
      ? Math.round(appsWithMatch.reduce((sum, app) => sum + (app.job_match?.match_score || 0), 0) / appsWithMatch.length)
      : 0;

    // Avg Interview: Reused coach scores
    const appsWithInterview = applications.filter(app => app.interview_sessions && app.interview_sessions.length > 0);
    let totalIntScore = 0;
    let totalIntCount = 0;
    appsWithInterview.forEach(app => {
      app.interview_sessions?.forEach(s => {
        if (s.overall_score) {
          totalIntScore += s.overall_score;
          totalIntCount++;
        }
      });
    });
    const avgInterview = totalIntCount > 0 ? Math.round(totalIntScore / totalIntCount) : 0;

    return {
      total,
      responseRate: Math.round((responseCount / total) * 100),
      interviewRate: Math.round((interviewCount / total) * 100),
      offerRate: Math.round((offerCount / total) * 100),
      avgAts,
      avgInterview
    };
  }, [applications]);

  // 3. Add Application Handler
  const handleAddApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    const activeResume = resumes.find(r => r.id === linkedResumeId);

    try {
      const res = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: companyName,
          job_title: jobTitle,
          job_description: jobDescription,
          job_url: jobUrl,
          location,
          employment_type: employmentType,
          salary_range: salaryRange,
          status,
          applied_at: appliedAt || null,
          job_match_id: linkedMatchId || null,
          resume_analysis_id: linkedResumeId || null,
          resume_snapshot_url: activeResume ? `/api/resumes/download?id=${activeResume.id}` : null,
          resume_snapshot_name: activeResume ? activeResume.resume_file_name : null,
          notes
        })
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      // Append linked interviews locally
      const newApp = { 
        ...data.application, 
        events: [{
          id: 'temp',
          application_id: data.application.id,
          event_type: 'system' as TimelineEventType,
          title: 'Application Created',
          description: `Added to the pipeline under ${status}.`,
          is_system: true,
          completed: true,
          created_at: new Date().toISOString()
        }],
        interview_sessions: interviewSessions.filter(s => linkedInterviewIds.includes(s.id))
      };

      // Patch the interview sessions remotely
      if (linkedInterviewIds.length > 0) {
        await fetch(`/api/applications/${newApp.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ linked_interview_ids: linkedInterviewIds })
        });
      }

      setApplications(prev => [newApp, ...prev]);
      setShowAddModal(false);
      resetForm();
    } catch (err: any) {
      setErrorMsg(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  // 4. Quick Status Update Handler (Kanban Columns transition)
  const handleQuickStatusChange = async (appId: string, newStatus: ApplicationStatus) => {
    try {
      const res = await fetch(`/api/applications/${appId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      // Update local state and append system transition timeline event
      setApplications(prev => prev.map(app => {
        if (app.id === appId) {
          const systemEvent: ApplicationEvent = {
            id: Math.random().toString(),
            application_id: appId,
            event_type: 'system',
            title: 'Status Changed',
            description: `Moved from ${app.status} to ${newStatus}.`,
            due_at: null,
            completed: true,
            is_system: true,
            created_at: new Date().toISOString()
          };
          const updatedEvents = app.events ? [...app.events, systemEvent] : [systemEvent];
          return { ...app, status: newStatus, events: updatedEvents };
        }
        return app;
      }));

      // Sync active detail modal highlights
      if (selectedApp && selectedApp.id === appId) {
        setSelectedApp(prev => prev ? { ...prev, status: newStatus } : null);
      }
    } catch (err) {
      console.error('Failed to change status:', err);
    }
  };

  // 5. Delete Application Handler
  const handleDeleteApplication = async (appId: string) => {
    if (!confirm('Are you sure you want to delete this application? This deletes all timeline tasks.')) return;
    try {
      const res = await fetch(`/api/applications/${appId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setApplications(prev => prev.filter(app => app.id !== appId));
      setSelectedApp(null);
    } catch (err) {
      console.error('Failed to delete application:', err);
    }
  };

  // 6. Timeline Task Handler (Create custom user event)
  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !taskTitle.trim()) return;
    setAddingTask(true);

    try {
      const res = await fetch(`/api/applications/${selectedApp.id}/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_type: taskType,
          title: taskTitle,
          due_at: taskDue || null,
          completed: false
        })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setApplications(prev => prev.map(app => {
        if (app.id === selectedApp.id) {
          const updatedEvents = app.events ? [...app.events, data.event] : [data.event];
          return { ...app, events: updatedEvents };
        }
        return app;
      }));

      setSelectedApp(prev => {
        if (!prev) return null;
        return { ...prev, events: prev.events ? [...prev.events, data.event] : [data.event] };
      });

      setTaskTitle('');
      setTaskDue('');
    } catch (err) {
      console.error('Failed to add task:', err);
    } finally {
      setAddingTask(false);
    }
  };

  // Toggle Task Completion
  const handleToggleTask = async (eventId: string, isCompleted: boolean) => {
    if (!selectedApp) return;

    try {
      const res = await fetch(`/api/applications/${selectedApp.id}/events`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_id: eventId,
          completed: isCompleted
        })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      // Local state sync
      const updater = (prevEvents: ApplicationEvent[] | undefined | null) => {
        if (!prevEvents) return [];
        return prevEvents.map(ev => ev.id === eventId ? { ...ev, completed: isCompleted } : ev);
      };

      setApplications(prev => prev.map(app => {
        if (app.id === selectedApp.id) {
          return { ...app, events: updater(app.events) };
        }
        return app;
      }));

      setSelectedApp(prev => {
        if (!prev) return null;
        return { ...prev, events: updater(prev.events) };
      });
    } catch (err) {
      console.error('Failed to toggle task:', err);
    }
  };

  // 7. AI Copilot generation
  const handleGenerateAIInsights = async () => {
    if (!selectedApp) return;
    setGeneratingAI(true);

    try {
      const res = await fetch(`/api/applications/${selectedApp.id}/ai-insights`, {
        method: 'POST'
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setApplications(prev => prev.map(app => {
        if (app.id === selectedApp.id) {
          return { ...app, ai_recommendations: data.insights };
        }
        return app;
      }));

      setSelectedApp(prev => {
        if (!prev) return null;
        return { ...prev, ai_recommendations: data.insights };
      });
    } catch (err: any) {
      alert(err.message || 'AI Generation failed');
    } finally {
      setGeneratingAI(false);
    }
  };

  // Clipboard helper
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const resetForm = () => {
    setCompanyName('');
    setJobTitle('');
    setJobDescription('');
    setJobUrl('');
    setLocation('');
    setEmploymentType('Full-time');
    setSalaryRange('');
    setStatus('Wishlist');
    setAppliedAt('');
    setLinkedMatchId('');
    setLinkedResumeId('');
    setLinkedInterviewIds([]);
    setNotes('');
  };

  return (
    <div className="min-h-screen bg-space relative overflow-hidden font-sans">
      {/* Background Cyber Grid */}
      <div className="absolute inset-0 cyber-grid opacity-[0.02] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(6,182,212,0.05),transparent)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 py-10 relative z-10">
        
        {/* Back navigation */}
        <Link 
          href="/dashboard" 
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-cyan-400 transition-colors duration-200 mb-8 group no-min"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          <span>Return to Dashboard</span>
        </Link>

        {/* Hero HUD */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-12 border-b border-white/[0.04] pb-8">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="bg-gradient-to-r from-cyan-500/20 to-violet-500/20 border border-cyan-500/30 px-3 py-0.5 rounded-full text-[10px] font-bold tracking-wider text-cyan-400 select-none">
                💼 APPLICATIONS HUD ACTIVE
              </span>
              <span className="font-mono text-[9px] text-slate-500 tracking-widest font-bold">SYS_OS: v8.0.tracker</span>
            </div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-tight">
              AI Application <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">Tracker</span>
            </h1>
            <p className="text-slate-400 text-sm mt-2 max-w-2xl leading-relaxed">
              Track your hiring stages, organize timeline follow-ups, link mock interview scores, and trigger AI Copilot research checklists for every role.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={() => setViewMode(viewMode === 'kanban' ? 'table' : 'kanban')}
              className="text-xs font-semibold px-4 flex items-center gap-2"
              noMin
            >
              {viewMode === 'kanban' ? (
                <>
                  <List className="w-4 h-4 text-cyan-400" />
                  <span>List View</span>
                </>
              ) : (
                <>
                  <Grid className="w-4 h-4 text-cyan-400" />
                  <span>Kanban View</span>
                </>
              )}
            </Button>

            <Button
              variant="primary"
              onClick={() => setShowAddModal(true)}
              className="text-xs font-bold px-4 flex items-center gap-2"
              noMin
            >
              <Plus className="w-4 h-4" />
              <span>Add Job</span>
            </Button>
          </div>
        </div>

        {/* Analytics Section - Reuses existing metrics from Feature 5 & 7 */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-8">
          <Card className="p-4 text-center">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Volume</div>
            <div className="text-xl font-bold text-white mt-1">{analytics.total}</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Response Rate</div>
            <div className="text-xl font-bold text-cyan-400 mt-1">{analytics.responseRate}%</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Interview Rate</div>
            <div className="text-xl font-bold text-violet-400 mt-1">{analytics.interviewRate}%</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Offer Rate</div>
            <div className="text-xl font-bold text-emerald-400 mt-1">{analytics.offerRate}%</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Avg ATS Match</div>
            <div className="text-xl font-bold text-white mt-1">
              {analytics.avgAts > 0 ? `${analytics.avgAts}%` : '—'}
            </div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Avg Mock Score</div>
            <div className="text-xl font-bold text-cyan-300 mt-1">
              {analytics.avgInterview > 0 ? analytics.avgInterview : '—'}
            </div>
          </Card>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-slate-900/30 border border-white/5 p-4 rounded-xl mb-8 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:max-w-xs">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
            <Input
              type="text"
              placeholder="Search company or role..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-full"
            />
          </div>

          <div className="flex flex-wrap gap-3 w-full md:w-auto items-center justify-end">
            <div className="w-36">
              <Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                {APPLICATION_STATUSES.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>

            <div className="w-32">
              <Select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="">All Types</option>
                {EMPLOYMENT_TYPES.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
            </div>

            <div className="w-36">
              <Input
                type="text"
                placeholder="Filter Location..."
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Primary View Area */}
        <AnimatePresence mode="wait">
          {filteredApps.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-20 bg-slate-950/20 border border-dashed border-white/5 rounded-2xl p-8"
            >
              <Briefcase className="w-10 h-10 text-slate-600 mx-auto mb-4" />
              <h3 className="text-sm font-bold text-slate-300 uppercase tracking-widest">No Applications Tracked</h3>
              <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto">
                No active job applications match your filters. Click &quot;Add Job&quot; to start tracking your hiring pipeline.
              </p>
            </motion.div>
          ) : viewMode === 'kanban' ? (
            /* Kanban Board */
            <motion.div
              key="kanban"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex gap-4 overflow-x-auto pb-6 select-none min-h-[500px]"
            >
              {APPLICATION_STATUSES.map(status => {
                const columnApps = filteredApps.filter(app => app.status === status);
                return (
                  <div key={status} className="flex-shrink-0 w-80 flex flex-col bg-slate-900/10 border border-white/[0.02] p-3 rounded-2xl min-h-[450px]">
                    <div className="flex items-center justify-between mb-4 px-2">
                      <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                        <span>{status}</span>
                      </h3>
                      <span className="text-[10px] font-mono text-slate-600 font-bold bg-slate-950 px-2 py-0.5 rounded-full">
                        {columnApps.length}
                      </span>
                    </div>

                    <div className="flex-1 space-y-3 overflow-y-auto max-h-[550px] pr-1">
                      {columnApps.map(app => {
                        const style = getStatusStyle(app.status);
                        const completedTasks = app.events?.filter(e => !e.is_system && e.completed).length || 0;
                        const totalTasks = app.events?.filter(e => !e.is_system).length || 0;

                        return (
                          <Card 
                            key={app.id} 
                            onClick={() => { setSelectedApp(app); setActiveDetailsTab('general'); }}
                            className="p-4 hover:border-cyan-500/20 hover:bg-slate-900/20 transition-all cursor-pointer group select-none"
                          >
                            <div className="text-[10px] text-slate-500 font-mono flex items-center justify-between mb-1.5">
                              <span>{app.company_name}</span>
                              {app.location && (
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-slate-600" />
                                  <span className="truncate max-w-[80px]">{app.location}</span>
                                </span>
                              )}
                            </div>
                            <h4 className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors line-clamp-1">
                              {app.job_title}
                            </h4>

                            <div className="flex flex-wrap gap-1.5 mt-3">
                              {app.employment_type && (
                                <span className="text-[8px] font-bold font-mono px-1.5 py-0.5 rounded bg-slate-950 border border-white/5 text-slate-400">
                                  {app.employment_type}
                                </span>
                              )}
                              {app.job_match?.match_score && (
                                <span className="text-[8px] font-bold font-mono px-1.5 py-0.5 rounded bg-cyan-950/20 border border-cyan-500/10 text-cyan-400">
                                  ATS: {app.job_match.match_score}%
                                </span>
                              )}
                              {app.interview_sessions && app.interview_sessions.length > 0 && (
                                <span className="text-[8px] font-bold font-mono px-1.5 py-0.5 rounded bg-violet-950/20 border border-violet-500/10 text-violet-400">
                                  Coach ({app.interview_sessions.length})
                                </span>
                              )}
                            </div>

                            {/* Kanban card footer */}
                            <div className="flex items-center justify-between mt-4.5 pt-3 border-t border-white/[0.02] text-[9px] font-mono text-slate-500">
                              <span>{app.applied_at ? `Applied: ${new Date(app.applied_at).toLocaleDateString()}` : 'No date set'}</span>
                              {totalTasks > 0 && (
                                <span className="flex items-center gap-1 text-[9px] text-slate-400 font-bold">
                                  <CheckSquare className="w-3 h-3 text-slate-500" />
                                  <span>{completedTasks}/{totalTasks} Tasks</span>
                                </span>
                              )}
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          ) : (
            /* Table / List View */
            <motion.div
              key="table"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="overflow-x-auto bg-slate-950/20 border border-white/5 rounded-2xl"
            >
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-slate-900/40 text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                    <th className="py-4 px-6">Role & Company</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6">Location & Type</th>
                    <th className="py-4 px-6">Date Applied</th>
                    <th className="py-4 px-6">ATS Match</th>
                    <th className="py-4 px-6" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03] text-xs">
                  {filteredApps.map(app => {
                    const style = getStatusStyle(app.status);
                    return (
                      <tr key={app.id} className="hover:bg-white/[0.01] transition-colors group">
                        <td className="py-4 px-6">
                          <button 
                            onClick={() => { setSelectedApp(app); setActiveDetailsTab('general'); }}
                            className="text-left no-min focus:outline-none"
                          >
                            <div className="font-bold text-white group-hover:text-cyan-400 transition-colors">{app.job_title}</div>
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">{app.company_name}</div>
                          </button>
                        </td>
                        <td className="py-4 px-6">
                          <Badge variant={app.status === 'Interview' ? 'violet' : app.status === 'Offer' ? 'emerald' : app.status === 'Online Assessment (OA)' ? 'cyan' : app.status === 'Rejected' ? 'red' : 'slate'}>
                            {app.status}
                          </Badge>
                        </td>
                        <td className="py-4 px-6">
                          <div className="text-slate-300">{app.location || '—'}</div>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">{app.employment_type || '—'}</div>
                        </td>
                        <td className="py-4 px-6 font-mono text-slate-400">
                          {app.applied_at ? new Date(app.applied_at).toLocaleDateString() : '—'}
                        </td>
                        <td className="py-4 px-6">
                          {app.job_match?.match_score ? (
                            <span className="font-mono text-cyan-400 font-bold">{app.job_match.match_score}% ({app.job_match.match_grade})</span>
                          ) : '—'}
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button 
                            onClick={() => handleDeleteApplication(app.id)}
                            className="text-slate-600 hover:text-red-400 transition-colors p-1 no-min"
                            aria-label="Delete application"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Add Application Modal Drawer */}
        <AnimatePresence>
          {showAddModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-2xl bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
              >
                <div className="p-6 border-b border-white/5 flex items-center justify-between">
                  <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <PlusCircle className="w-4 h-4 text-cyan-400" />
                    <span>Create Job Application</span>
                  </h2>
                  <button 
                    onClick={() => setShowAddModal(false)}
                    className="text-slate-500 hover:text-white transition-colors no-min"
                    aria-label="Close modal"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleAddApplication} className="p-6 overflow-y-auto space-y-5 flex-1 text-left">
                  
                  {/* Link ATS Match selection */}
                  <div>
                    <label htmlFor="linked_match" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Populate from ATS Match (Optional)</label>
                    <Select
                      id="linked_match"
                      value={linkedMatchId}
                      onChange={(e) => handleLinkMatchChange(e.target.value)}
                    >
                      <option value="">Do not link ATS Matcher data</option>
                      {jobMatches.map(m => (
                        <option key={m.id} value={m.id}>
                          [{m.match_score}%] {m.company_name} — {m.job_title}
                        </option>
                      ))}
                    </Select>
                  </div>

                  {/* Company & Role */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="comp_name" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Company Name</label>
                      <Input
                        id="comp_name"
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="e.g. Google, Vercel"
                      />
                    </div>
                    <div>
                      <label htmlFor="job_title" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Job Title</label>
                      <Input
                        id="job_title"
                        type="text"
                        required
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        placeholder="e.g. Senior Software Engineer"
                      />
                    </div>
                  </div>

                  {/* Location & Type */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="job_loc" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Location</label>
                      <Input
                        id="job_loc"
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g. San Francisco, Remote"
                      />
                    </div>
                    <div>
                      <label htmlFor="emp_type" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Employment Type</label>
                      <Select
                        id="emp_type"
                        value={employmentType}
                        onChange={(e) => setEmploymentType(e.target.value as EmploymentType)}
                      >
                        {EMPLOYMENT_TYPES.map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label htmlFor="salary" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Salary Range</label>
                      <Input
                        id="salary"
                        type="text"
                        value={salaryRange}
                        onChange={(e) => setSalaryRange(e.target.value)}
                        placeholder="e.g. $140k - $170k"
                      />
                    </div>
                  </div>

                  {/* Lifecycle Status & Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="job_status" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Pipeline Status</label>
                      <Select
                        id="job_status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value as ApplicationStatus)}
                      >
                        {APPLICATION_STATUSES.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label htmlFor="applied_date" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Date Applied (Optional)</label>
                      <Input
                        id="applied_date"
                        type="date"
                        value={appliedAt}
                        onChange={(e) => setAppliedAt(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Snapshot Resume Reference */}
                  <div>
                    <label htmlFor="resume_snapshot" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Resume Version Snapshot (Recommended)</label>
                    <Select
                      id="resume_snapshot"
                      value={linkedResumeId}
                      onChange={(e) => setLinkedResumeId(e.target.value)}
                    >
                      <option value="">Do not link resume snapshot</option>
                      {resumes.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.resume_file_name} (Uploaded: {new Date(r.created_at).toLocaleDateString()})
                        </option>
                      ))}
                    </Select>
                  </div>

                  {/* Multi interview rounds selector */}
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Link Existing Interview Sessions</label>
                    <div className="border border-white/5 bg-slate-950/40 p-3 rounded-xl max-h-32 overflow-y-auto space-y-2">
                      {interviewSessions.filter(s => !s.application_id).map(s => {
                        const isChecked = linkedInterviewIds.includes(s.id);
                        return (
                          <label key={s.id} className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                setLinkedInterviewIds(prev => 
                                  isChecked ? prev.filter(id => id !== s.id) : [...prev, s.id]
                                );
                              }}
                              className="rounded border-white/10 bg-slate-900 text-cyan-500 focus:ring-0"
                            />
                            <span>[{s.overall_score ? `Score: ${s.overall_score}` : 'Ungraded'}] Mock Interview: {s.target_role} ({s.company_name})</span>
                          </label>
                        );
                      })}
                      {interviewSessions.filter(s => !s.application_id).length === 0 && (
                        <div className="text-[10px] text-slate-600 font-mono">No unlinked mock interviews available.</div>
                      )}
                    </div>
                  </div>

                  {/* Job description & notes */}
                  <div>
                    <label htmlFor="job_desc" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Job Description</label>
                    <Textarea
                      id="job_desc"
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      placeholder="Paste job details..."
                      rows={3}
                    />
                  </div>

                  <div>
                    <label htmlFor="job_url" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Job Post URL</label>
                    <Input
                      id="job_url"
                      type="url"
                      value={jobUrl}
                      onChange={(e) => setJobUrl(e.target.value)}
                      placeholder="https://careers.google.com/jobs/..."
                    />
                  </div>

                  <div>
                    <label htmlFor="notes" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-2">Personal Notes</label>
                    <Textarea
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Enter follow-up reminders, salary packages details..."
                      rows={2}
                    />
                  </div>

                  {errorMsg && (
                    <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={loading}
                    className="w-full py-3 text-xs uppercase tracking-widest font-bold"
                  >
                    {loading ? 'Submitting...' : 'Register Application'}
                  </Button>

                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Application Details Modal/Drawer */}
        <AnimatePresence>
          {selectedApp && (
            <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/80 backdrop-blur-sm">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="w-full max-w-2xl bg-slate-900 border-l border-white/10 h-full shadow-2xl flex flex-col relative text-left"
              >
                {/* Header detail */}
                <div className="p-6 border-b border-white/5 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">{selectedApp.company_name}</div>
                    <h2 className="text-base font-bold text-white mt-1">{selectedApp.job_title}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleDeleteApplication(selectedApp.id)}
                      className="text-slate-500 hover:text-red-400 transition-colors p-2 no-min"
                      title="Delete application"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => setSelectedApp(null)}
                      className="text-slate-400 hover:text-white transition-colors p-2 no-min"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Tabs selection HUD */}
                <div className="flex border-b border-white/5 px-6 bg-slate-950/40">
                  {([
                    { id: 'general', label: 'Overview' },
                    { id: 'timeline', label: 'Timeline & Tasks' },
                    { id: 'interviews', label: 'Mock Rounds' },
                    { id: 'ai', label: 'AI Copilot' }
                  ] as const).map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveDetailsTab(tab.id)}
                      className={`py-3 px-4 text-xs font-semibold border-b-2 transition-colors no-min ${
                        activeDetailsTab === tab.id 
                          ? 'border-cyan-500 text-cyan-400' 
                          : 'border-transparent text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Tab content area */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  
                  {activeDetailsTab === 'general' && (
                    <div className="space-y-6">
                      
                      {/* Interactive Stage Picker */}
                      <Card className="p-4 space-y-3 bg-slate-950/30">
                        <label htmlFor="detail-status" className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Hiring Stage Status</label>
                        <Select
                          id="detail-status"
                          value={selectedApp.status}
                          onChange={(e) => handleQuickStatusChange(selectedApp.id, e.target.value as ApplicationStatus)}
                        >
                          {APPLICATION_STATUSES.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </Select>
                      </Card>

                      <div className="grid grid-cols-2 gap-4">
                        <Card className="p-4 space-y-1">
                          <div className="text-[10px] font-mono text-slate-500">LOCATION</div>
                          <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-cyan-400" />
                            <span>{selectedApp.location || 'Not Specified'}</span>
                          </div>
                        </Card>
                        <Card className="p-4 space-y-1">
                          <div className="text-[10px] font-mono text-slate-500">TYPE / CONTRACT</div>
                          <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                            <Briefcase className="w-4 h-4 text-cyan-400" />
                            <span>{selectedApp.employment_type || 'Not Specified'}</span>
                          </div>
                        </Card>
                        <Card className="p-4 space-y-1">
                          <div className="text-[10px] font-mono text-slate-500">SALARY RANGE</div>
                          <div className="text-sm font-semibold text-emerald-400 flex items-center gap-1.5">
                            <DollarSign className="w-4 h-4 text-emerald-400" />
                            <span>{selectedApp.salary_range || 'Not Disclosed'}</span>
                          </div>
                        </Card>
                        <Card className="p-4 space-y-1">
                          <div className="text-[10px] font-mono text-slate-500">ATS MATCH SCORE</div>
                          <div className="text-sm font-semibold text-white flex items-center gap-1.5">
                            <Award className="w-4 h-4 text-cyan-400" />
                            <span>{selectedApp.job_match?.match_score ? `${selectedApp.job_match.match_score}% (${selectedApp.job_match.match_grade})` : 'No Match Record'}</span>
                          </div>
                        </Card>
                      </div>

                      {/* Resume Snapshot reference (Feature 8 analytics preparation) */}
                      <Card className="p-4 bg-slate-950/20 border border-white/5 space-y-2">
                        <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Resume Snapshot Used</span>
                        </div>
                        {selectedApp.resume_snapshot_name ? (
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-300 font-medium">{selectedApp.resume_snapshot_name}</span>
                            {selectedApp.resume_snapshot_url && (
                              <a 
                                href={selectedApp.resume_snapshot_url}
                                download
                                className="text-cyan-400 hover:underline flex items-center gap-1 no-min text-[10px] font-bold font-mono"
                              >
                                <span>DOWNLOAD SNAPSHOT</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-500 italic">No resume version snapshotted at time of application.</div>
                        )}
                      </Card>

                      {/* Job Description details */}
                      {selectedApp.job_description && (
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Job Description Details</h4>
                          <div className="border border-white/5 bg-slate-950/40 p-4 rounded-xl text-xs text-slate-300 leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap">
                            {selectedApp.job_description}
                          </div>
                        </div>
                      )}

                      {/* Job URL post */}
                      {selectedApp.job_url && (
                        <div>
                          <a
                            href={selectedApp.job_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors no-min"
                          >
                            <span>Open original job posting</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}

                      {/* Notes details */}
                      {selectedApp.notes && (
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Hiring Notes</h4>
                          <div className="border border-white/5 bg-slate-950/40 p-4 rounded-xl text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                            {selectedApp.notes}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeDetailsTab === 'timeline' && (
                    <div className="space-y-6">
                      
                      {/* Timeline list of events */}
                      <div className="space-y-4">
                        <h4 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Pipeline Timeline Log</h4>
                        <div className="relative border-l border-white/10 pl-6 ml-3 space-y-6">
                          {(selectedApp.events || []).map((ev) => {
                            const isCompleted = ev.completed;
                            return (
                              <div key={ev.id} className="relative">
                                {/* Timeline nodes */}
                                <div className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 flex items-center justify-center bg-slate-900 ${
                                  ev.is_system 
                                    ? 'border-cyan-500 text-cyan-400' 
                                    : isCompleted 
                                      ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10' 
                                      : 'border-slate-700 text-slate-600'
                                }`}>
                                  {isCompleted && !ev.is_system && <Check className="w-2.5 h-2.5" />}
                                </div>

                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <div>
                                    <div className={`text-xs font-bold ${ev.is_system ? 'text-cyan-300' : isCompleted ? 'text-slate-400 line-through' : 'text-white'}`}>
                                      {ev.title}
                                    </div>
                                    {ev.description && (
                                      <p className="text-[10px] text-slate-500 mt-0.5 leading-normal max-w-md">{ev.description}</p>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-3">
                                    {ev.due_at && (
                                      <span className="text-[9px] font-mono text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded flex items-center gap-1">
                                        <Clock className="w-2.5 h-2.5" />
                                        <span>Due: {new Date(ev.due_at).toLocaleDateString()}</span>
                                      </span>
                                    )}
                                    
                                    {!ev.is_system && (
                                      <input
                                        type="checkbox"
                                        checked={isCompleted}
                                        onChange={() => handleToggleTask(ev.id, !isCompleted)}
                                        className="rounded border-white/10 bg-slate-900 text-emerald-500 focus:ring-0 cursor-pointer"
                                        aria-label="Toggle task completion"
                                      />
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}

                          {(selectedApp.events || []).length === 0 && (
                            <div className="text-xs text-slate-500 italic">No timeline events recorded.</div>
                          )}
                        </div>
                      </div>

                      {/* Add Custom task form */}
                      <Card className="p-4 space-y-4 border border-white/5 bg-slate-950/20">
                        <h4 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                          <PlusCircle className="w-3.5 h-3.5 text-cyan-400" />
                          <span>Create Custom Task / Reminder</span>
                        </h4>
                        
                        <form onSubmit={handleAddTask} className="space-y-4">
                          <div>
                            <label htmlFor="task_title" className="block text-[9px] font-mono text-slate-500 uppercase mb-1">Task Title</label>
                            <Input
                              id="task_title"
                              type="text"
                              value={taskTitle}
                              onChange={(e) => setTaskTitle(e.target.value)}
                              placeholder="e.g. Prepare presentation, Follow up with HR recruiter"
                              required
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label htmlFor="task_type" className="block text-[9px] font-mono text-slate-500 uppercase mb-1">Event Category</label>
                              <Select
                                id="task_type"
                                value={taskType}
                                onChange={(e) => setTaskType(e.target.value as TimelineEventType)}
                              >
                                <option value="task">Todo Task</option>
                                <option value="follow_up">Follow Up</option>
                                <option value="call">Call / Screen</option>
                                <option value="reminder">Reminder</option>
                                <option value="note">Note</option>
                              </Select>
                            </div>

                            <div>
                              <label htmlFor="task_due" className="block text-[9px] font-mono text-slate-500 uppercase mb-1">Due Date</label>
                              <Input
                                id="task_due"
                                type="date"
                                value={taskDue}
                                onChange={(e) => setTaskDue(e.target.value)}
                              />
                            </div>
                          </div>

                          <Button
                            type="submit"
                            variant="secondary"
                            disabled={addingTask || !taskTitle.trim()}
                            className="w-full py-2 text-xs font-bold"
                          >
                            {addingTask ? 'Creating...' : 'Append Task'}
                          </Button>
                        </form>
                      </Card>

                    </div>
                  )}

                  {activeDetailsTab === 'interviews' && (
                    <div className="space-y-4">
                      <h4 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Associated Interview Rounds</h4>
                      
                      <div className="space-y-3">
                        {interviewSessions.filter(s => s.application_id === selectedApp.id).map(session => (
                          <Card key={session.id} className="p-4 flex items-center justify-between border-white/[0.04] bg-slate-950/20">
                            <div>
                              <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">ROLE INTERVIEW ROUND</div>
                              <div className="text-xs font-bold text-white mt-1 capitalize">{session.interview_type} Practice Round</div>
                              {session.completed_at && (
                                <div className="text-[10px] text-slate-500 font-mono mt-0.5">Finished: {new Date(session.completed_at).toLocaleDateString()}</div>
                              )}
                            </div>

                            <div className="text-right">
                              <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">SCORE</div>
                              <div className="text-base font-bold text-cyan-400 mt-1">
                                {session.overall_score ? `${session.overall_score}/100` : '—'}
                              </div>
                            </div>
                          </Card>
                        ))}

                        {interviewSessions.filter(s => s.application_id === selectedApp.id).length === 0 && (
                          <div className="text-center py-8 border border-white/5 rounded-xl bg-slate-950/10 space-y-4">
                            <Clock className="w-6 h-6 text-slate-600 mx-auto" />
                            <div className="text-[10px] text-slate-500 font-mono">No mock interviews linked to this application.</div>
                            <Link
                              href={`/interview?company=${encodeURIComponent(selectedApp.company_name)}&role=${encodeURIComponent(selectedApp.job_title)}&difficulty=mid&focus=technical`}
                              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-pink-500/10 border border-pink-500/30 text-pink-400 text-xs font-bold hover:bg-pink-500/20 transition-all no-min"
                            >
                              Start Mock Interview
                            </Link>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {activeDetailsTab === 'ai' && (
                    <div className="space-y-6">
                      
                      {/* AI Copilot insights generator view */}
                      {!selectedApp.ai_recommendations || Object.keys(selectedApp.ai_recommendations).length === 0 ? (
                        <div className="text-center py-10 bg-slate-950/20 border border-white/5 rounded-2xl p-6 space-y-4">
                          <Sparkles className="w-8 h-8 text-cyan-400 animate-pulse mx-auto" />
                          <div>
                            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest">AI Application Copilot Ready</h3>
                            <p className="text-[10px] text-slate-500 mt-1.5 max-w-sm mx-auto leading-normal">
                              Analyze the job description details against your resume to generate outreach drafts and interview prep guides.
                            </p>
                          </div>
                          <Button
                            variant="primary"
                            onClick={handleGenerateAIInsights}
                            disabled={generatingAI}
                            className="text-xs font-bold px-6 py-2 flex items-center gap-2 mx-auto"
                          >
                            {generatingAI ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                <span>Analyzing Job Details...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Generate Copilot Insights</span>
                              </>
                            )}
                          </Button>
                        </div>
                      ) : (
                        /* Insights content details split */
                        <div className="space-y-6 text-left">
                          
                          {/* Outreach email */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <h4 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Recruiter Outreach Draft</h4>
                              <button 
                                onClick={() => copyToClipboard(selectedApp.ai_recommendations?.recruiter_outreach || '', 'outreach')}
                                className="text-[9px] font-mono font-bold text-cyan-400 hover:underline no-min"
                              >
                                {copiedText === 'outreach' ? 'Copied!' : 'Copy to Clipboard'}
                              </button>
                            </div>
                            <div className="border border-white/5 bg-slate-950/40 p-4 rounded-xl text-xs text-slate-300 leading-relaxed font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
                              {selectedApp.ai_recommendations.recruiter_outreach}
                            </div>
                          </div>

                          {/* Follow up template */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <h4 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Follow Up script (7 Days)</h4>
                              <button 
                                onClick={() => copyToClipboard(selectedApp.ai_recommendations?.follow_up_template || '', 'followup')}
                                className="text-[9px] font-mono font-bold text-cyan-400 hover:underline no-min"
                              >
                                {copiedText === 'followup' ? 'Copied!' : 'Copy to Clipboard'}
                              </button>
                            </div>
                            <div className="border border-white/5 bg-slate-950/40 p-4 rounded-xl text-xs text-slate-300 leading-relaxed font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
                              {selectedApp.ai_recommendations.follow_up_template}
                            </div>
                          </div>

                          {/* Strategic Prep */}
                          <div className="space-y-2.5">
                            <h4 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Pitch & Focus Strategy</h4>
                            <div className="space-y-2">
                              {selectedApp.ai_recommendations.strategic_prep?.map((point, i) => (
                                <div key={i} className="flex gap-2 text-xs text-slate-300">
                                  <span className="text-cyan-400 font-bold font-mono">▸</span>
                                  <span>{point}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Company Research */}
                          <div className="space-y-2.5">
                            <h4 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Strategic Company Research Checkpoints</h4>
                            <div className="space-y-2">
                              {selectedApp.ai_recommendations.company_research?.map((point, i) => (
                                <div key={i} className="flex gap-2 text-xs text-slate-300">
                                  <span className="text-cyan-400 font-bold font-mono">▸</span>
                                  <span>{point}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Interview focus */}
                          <div className="space-y-2.5">
                            <h4 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Likely Interview Questions</h4>
                            <div className="space-y-2">
                              {selectedApp.ai_recommendations.interview_focus?.map((point, i) => (
                                <div key={i} className="flex gap-2 text-xs text-slate-300">
                                  <span className="text-cyan-400 font-bold font-mono">▸</span>
                                  <span>{point}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Negotiation notes */}
                          {selectedApp.ai_recommendations.negotiation_notes && (
                            <div className="space-y-2">
                              <h4 className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider">Negotiation Intelligence</h4>
                              <div className="border border-white/5 bg-slate-950/40 p-4 rounded-xl text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                                {selectedApp.ai_recommendations.negotiation_notes}
                              </div>
                            </div>
                          )}

                        </div>
                      )}

                    </div>
                  )}

                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
