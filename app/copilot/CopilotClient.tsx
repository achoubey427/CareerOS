'use client';

import React, { useState, useEffect, useRef } from 'react';
import { type User } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';
import {
  Plus,
  MessageSquare,
  Trash2,
  Edit3,
  Send,
  Sparkles,
  Check,
  X,
  ChevronRight,
  Briefcase,
  Map,
  BookOpen,
  Target,
  Cpu,
  TrendingUp,
  Award
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import Link from 'next/link';

interface Session {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface Message {
  id: string;
  session_id: string;
  role: 'user' | 'model';
  content: string;
  created_at: string;
}

interface CopilotClientProps {
  user: User;
  profile: any;
  analysis: any;
  roadmap: any;
  initialSkills: any[];
  applications: any[];
  initialSessions: Session[];
}

export default function CopilotClient({
  user,
  profile,
  analysis,
  roadmap,
  initialSkills,
  applications,
  initialSessions
}: CopilotClientProps) {
  const [sessions, setSessions] = useState<Session[]>(initialSessions);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    initialSessions.length > 0 ? initialSessions[0].id : null
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [inputValue, setInputValue] = useState('');

  // Rename states
  const [renamingSessionId, setRenamingSessionId] = useState<string | null>(null);
  const [renameTitleValue, setRenameTitleValue] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, sendingMessage]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        router.push('/dashboard');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router]);

  // Load message history when active session changes
  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }

    const fetchMessages = async () => {
      setLoadingMessages(true);
      try {
        const response = await fetch(`/api/copilot/sessions/${activeSessionId}`);
        if (response.ok) {
          const data = await response.json();
          setMessages(data);
        }
      } catch (err) {
        console.error('Failed to load message history:', err);
      } finally {
        setLoadingMessages(false);
      }
    };

    fetchMessages();
  }, [activeSessionId]);

  // Dynamic context-aware suggested prompts
  const getSuggestedPrompts = () => {
    const prompts = [];
    const atsScore = analysis?.ats_score;
    const resumeScore = analysis?.resume_score;

    if (!analysis || (atsScore !== null && atsScore < 75)) {
      prompts.push({
        text: 'How can I optimize my resume for better ATS alignment?',
        label: 'Optimize ATS Alignment'
      });
    }
    if (roadmap) {
      prompts.push({
        text: `Summarize my learning roadmap checkpoints to become a ${profile?.target_role || 'target role'}.`,
        label: 'Explain Roadmap Progress'
      });
    } else {
      prompts.push({
        text: 'Can you help me design a career roadmap to transition into Software Engineering?',
        label: 'Design Roadmap'
      });
    }
    if (applications.length === 0) {
      prompts.push({
        text: 'What are the best job search strategies for entry level tech positions?',
        label: 'Start Job Hunting'
      });
    } else {
      prompts.push({
        text: 'How do I prepare for technical interviews for my active job tracker applications?',
        label: 'Prep Active Interviews'
      });
    }
    if (analysis && (analysis.weaknesses?.length || 0) > 0) {
      prompts.push({
        text: 'Walk me through how to fix the primary weaknesses identified in my resume analysis.',
        label: 'Fix Resume Weaknesses'
      });
    }
    return prompts.slice(0, 3);
  };

  const suggestedPrompts = getSuggestedPrompts();

  // Create chat session
  const handleCreateSession = async () => {
    try {
      const response = await fetch('/api/copilot/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'New Conversation' })
      });
      if (response.ok) {
        const newSession = await response.json();
        setSessions(prev => [newSession, ...prev]);
        setActiveSessionId(newSession.id);
        setMessages([]);
      }
    } catch (err) {
      console.error('Failed to create session:', err);
    }
  };

  // Delete chat session
  const handleDeleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this conversation?')) return;

    try {
      const response = await fetch(`/api/copilot/sessions/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setSessions(prev => prev.filter(s => s.id !== id));
        if (activeSessionId === id) {
          const remaining = sessions.filter(s => s.id !== id);
          setActiveSessionId(remaining.length > 0 ? remaining[0].id : null);
        }
      }
    } catch (err) {
      console.error('Failed to delete session:', err);
    }
  };

  // Rename chat session
  const handleRenameSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const sessionToRename = sessions.find(s => s.id === id);
    if (sessionToRename) {
      setRenamingSessionId(id);
      setRenameTitleValue(sessionToRename.title);
    }
  };

  const submitRename = async (id: string) => {
    const titleTrimmed = renameTitleValue.trim();
    if (!titleTrimmed) {
      setRenamingSessionId(null);
      return;
    }

    try {
      const response = await fetch(`/api/copilot/sessions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: titleTrimmed })
      });
      if (response.ok) {
        const updated = await response.json();
        setSessions(prev => prev.map(s => (s.id === id ? updated : s)));
      }
    } catch (err) {
      console.error('Failed to rename session:', err);
    } finally {
      setRenamingSessionId(null);
    }
  };

  // Send message
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || sendingMessage) return;

    let currentSessionId = activeSessionId;

    // Auto-create session if none active
    if (!currentSessionId) {
      try {
        const response = await fetch('/api/copilot/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'New Conversation' })
        });
        if (response.ok) {
          const newSession = await response.json();
          setSessions(prev => [newSession, ...prev]);
          currentSessionId = newSession.id;
          setActiveSessionId(newSession.id);
        } else {
          return;
        }
      } catch (err) {
        console.error('Failed to create initial session:', err);
        return;
      }
    }

    if (!currentSessionId) return;

    const userMsgText = text.trim();
    setInputValue('');

    // Optimistically add user message to timeline
    const tempUserMsg: Message = {
      id: Math.random().toString(),
      session_id: currentSessionId,
      role: 'user',
      content: userMsgText,
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempUserMsg]);
    setSendingMessage(true);

    try {
      const response = await fetch('/api/copilot/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: currentSessionId,
          message: userMsgText
        })
      });

      if (response.ok) {
        const data = await response.json();
        const modelMsg: Message = {
          id: Math.random().toString(),
          session_id: currentSessionId,
          role: 'model',
          content: data.content,
          created_at: new Date().toISOString()
        };
        setMessages(prev => [...prev, modelMsg]);

        // If title generated, update in sessions list
        if (data.sessionTitle) {
          setSessions(prev =>
            prev.map(s => (s.id === currentSessionId ? { ...s, title: data.sessionTitle } : s))
          );
        }
      } else {
        const errData = await response.json();
        alert(errData.error || 'Failed to generate AI response.');
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSendingMessage(false);
    }
  };

  // Compile stats for Right Sidebar
  const activeSkillsCount = initialSkills.filter((s) => !s.is_recommended).length;
  const recommendedCount = initialSkills.filter((s) => s.is_recommended).length;
  const careerReadiness = (activeSkillsCount + recommendedCount) > 0
    ? Math.round((activeSkillsCount / (activeSkillsCount + recommendedCount)) * 100)
    : 100;

  return (
    <div className="flex h-screen bg-space text-slate-100 overflow-hidden font-sans">
      {/* 1. LEFT SIDEBAR: Sessions List */}
      <aside className="w-80 border-r border-slate-800 bg-slate-950/40 backdrop-blur-xl flex flex-col h-full z-10">
        <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-cyan-400" />
            <h2 className="font-display font-semibold text-base tracking-wide text-white">
              Nexus Conversations
            </h2>
          </div>
          <button
            onClick={handleCreateSession}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:text-cyan-400 hover:border-cyan-500/50 transition-all duration-200"
            title="Start New Conversation"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {sessions.length === 0 ? (
            <div className="text-center py-8 text-sm text-slate-600">
              No conversations started.
            </div>
          ) : (
            sessions.map(session => {
              const isActive = session.id === activeSessionId;
              const isRenaming = session.id === renamingSessionId;

              return (
                <div
                  key={session.id}
                  onClick={() => !isRenaming && setActiveSessionId(session.id)}
                  className={`group relative flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-slate-900/60 border-cyan-500/30 text-white shadow-lg shadow-cyan-950/20'
                      : 'bg-transparent border-transparent text-slate-400 hover:bg-slate-900/30 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <MessageSquare className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-500'}`} />
                    {isRenaming ? (
                      <input
                        type="text"
                        value={renameTitleValue}
                        onChange={e => setRenameTitleValue(e.target.value)}
                        onBlur={() => submitRename(session.id)}
                        onKeyDown={e => {
                          if (e.key === 'Enter') submitRename(session.id);
                          if (e.key === 'Escape') setRenamingSessionId(null);
                        }}
                        autoFocus
                        className="bg-slate-950 border border-slate-800 text-slate-100 px-2 py-0.5 rounded text-xs outline-none focus:border-cyan-500 min-w-0 w-full"
                        onClick={e => e.stopPropagation()}
                      />
                    ) : (
                      <span className="truncate pr-4 font-medium">
                        {session.title}
                      </span>
                    )}
                  </div>

                  {!isRenaming && (
                    <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity duration-150 absolute right-2 bg-slate-900/90 pl-1 py-0.5 rounded-md">
                      <button
                        onClick={e => handleRenameSession(session.id, e)}
                        className="p-1 rounded hover:bg-slate-800 text-slate-500 hover:text-cyan-400"
                        title="Rename Session"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={e => handleDeleteSession(session.id, e)}
                        className="p-1 rounded hover:bg-slate-800 text-slate-500 hover:text-rose-400"
                        title="Delete Session"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </aside>

      {/* 2. CENTER WORKSPACE: Conversational Console */}
      <main className="flex-1 flex flex-col h-full bg-slate-950/20 backdrop-blur-sm relative">
        {/* Header */}
        <header className="h-16 border-b border-slate-900/60 bg-slate-950/20 backdrop-blur-md flex items-center justify-between px-6 z-10">
          <Link href="/dashboard" className="flex items-center gap-3 hover:opacity-90 transition-opacity no-min">
            <div className="relative">
              <div className="absolute inset-0 bg-cyan-500/20 blur-md rounded-full"></div>
              <Cpu className="w-6 h-6 text-cyan-400 relative" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-white tracking-wide">
                Nexus AI Copilot
              </h1>
              <p className="text-xs text-slate-500 font-mono">
                Connected to CareerOS context
              </p>
            </div>
          </Link>

          <Link href="/dashboard" className="px-4 py-2 rounded-xl border border-white/5 bg-slate-800/80 hover:bg-slate-700 transition-colors text-xs font-bold text-slate-300 uppercase tracking-widest no-min">
            ← Return to Dashboard
          </Link>
        </header>

        {/* Messaging Area */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {messages.length === 0 ? (
            /* Empty State Container */
            <div className="max-w-2xl mx-auto py-12 flex flex-col items-center justify-center text-center h-full">
              <div className="relative w-16 h-16 mb-6 flex items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500/10 to-violet-600/10 border border-cyan-500/20 shadow-lg shadow-cyan-950/20">
                <Sparkles className="w-8 h-8 text-cyan-400" />
              </div>
              <h3 className="font-display font-bold text-2xl text-white mb-2 tracking-wide">
                Meet Nexus, your Career Copilot
              </h3>
              <p className="text-sm text-slate-400 max-w-md mb-8 leading-relaxed">
                Nexus is synced to your resume analyses, learning roadmap, and applied job pipeline. Ask anything to strategize your next career step.
              </p>

              {/* Dynamic Suggested Prompts */}
              <div className="w-full grid grid-cols-1 gap-3.5">
                {suggestedPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(prompt.text)}
                    className="w-full text-left px-5 py-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 hover:border-cyan-500/40 hover:bg-slate-900/80 transition-all duration-300 group flex items-center justify-between"
                  >
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400 block mb-1">
                        {prompt.label}
                      </span>
                      <p className="text-sm font-medium text-slate-200 group-hover:text-white transition-colors">
                        {prompt.text}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Chat timeline */
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.map((msg, index) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id || index}
                    className={`flex items-start gap-4 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center flex-shrink-0">
                        <Cpu className="w-4.5 h-4.5 text-cyan-400" />
                      </div>
                    )}
                    <div
                      className={`max-w-[85%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-gradient-to-br from-cyan-600 to-cyan-700 text-white font-medium shadow-lg shadow-cyan-950/20'
                          : 'bg-slate-900/50 border border-slate-800/80 text-slate-200 shadow-md backdrop-blur-sm'
                      }`}
                    >
                      <div className="prose prose-invert max-w-none text-slate-200 whitespace-pre-wrap">
                        {msg.content}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Pulsing Loading skeleton */}
              {sendingMessage && (
                <div className="flex items-start gap-4 justify-start">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center flex-shrink-0 animate-pulse">
                    <Cpu className="w-4.5 h-4.5 text-slate-600" />
                  </div>
                  <div className="max-w-[70%] rounded-2xl px-5 py-3.5 bg-slate-900/50 border border-slate-800/80 text-slate-200 backdrop-blur-sm flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2.5 h-2.5 bg-cyan-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Bar */}
        <footer className="p-4 border-t border-slate-900/60 bg-slate-950/40 backdrop-blur-md">
          <form
            onSubmit={e => {
              e.preventDefault();
              handleSendMessage(inputValue);
            }}
            className="max-w-3xl mx-auto relative flex items-center"
          >
            <input
              type="text"
              value={inputValue}
              onChange={e => setInputValue(e.target.value)}
              placeholder="Ask Nexus about your resume, roadmap gaps, or interviews..."
              disabled={sendingMessage}
              className="w-full bg-slate-900 border border-slate-800/80 rounded-2xl py-4 pl-5 pr-14 outline-none focus:border-cyan-500/50 text-sm text-slate-100 placeholder-slate-500 transition-all shadow-inner"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || sendingMessage}
              className={`absolute right-3 p-2.5 rounded-xl transition-all duration-200 ${
                inputValue.trim() && !sendingMessage
                  ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-md shadow-cyan-500/25'
                  : 'bg-slate-800 text-slate-600 cursor-not-allowed'
              }`}
            >
              <Send className="w-4.5 h-4.5" />
            </button>
          </form>
        </footer>
      </main>

      {/* 3. RIGHT SIDEBAR: Live Career Telemetry Console */}
      <aside className="w-80 border-l border-slate-800 bg-slate-950/40 backdrop-blur-xl p-5 flex flex-col h-full z-10 overflow-y-auto">
        <h3 className="font-display font-bold text-sm uppercase tracking-wider text-slate-400 mb-6 flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cyan-400" />
          Live Career Telemetry
        </h3>

        <div className="space-y-6">
          {/* Resume Score widget */}
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/30 p-4.5 shadow-md">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                Resume Quality
              </span>
              <Award className="w-4.5 h-4.5 text-cyan-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-display font-extrabold text-white">
                {analysis?.resume_score !== null && analysis?.resume_score !== undefined ? analysis.resume_score : '—'}
              </span>
              <span className="text-sm text-slate-500 font-medium">/100</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-1.5 mt-3 overflow-hidden border border-slate-900">
              <div
                className="bg-gradient-to-r from-cyan-500 to-cyan-400 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${analysis?.resume_score || 0}%` }}
              />
            </div>
          </div>

          {/* ATS Score widget */}
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/30 p-4.5 shadow-md">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                ATS Alignment
              </span>
              <Target className="w-4.5 h-4.5 text-violet-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-display font-extrabold text-white">
                {analysis?.ats_score !== null && analysis?.ats_score !== undefined ? analysis.ats_score : '—'}
              </span>
              <span className="text-sm text-slate-500 font-medium">%</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-1.5 mt-3 overflow-hidden border border-slate-900">
              <div
                className="bg-gradient-to-r from-violet-500 to-violet-400 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${analysis?.ats_score || 0}%` }}
              />
            </div>
          </div>

          {/* Career Readiness widget */}
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/30 p-4.5 shadow-md">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                Career Readiness
              </span>
              <Sparkles className="w-4.5 h-4.5 text-amber-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-display font-extrabold text-white">
                {careerReadiness}
              </span>
              <span className="text-sm text-slate-500 font-medium">%</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-1.5 mt-3 overflow-hidden border border-slate-900">
              <div
                className="bg-gradient-to-r from-amber-500 to-amber-400 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${careerReadiness}%` }}
              />
            </div>
          </div>

          {/* Roadmap Progress widget */}
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/30 p-4.5 shadow-md">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                Roadmap Progress
              </span>
              <Map className="w-4.5 h-4.5 text-emerald-400" />
            </div>
            <div className="text-sm font-semibold text-slate-200 truncate mb-1">
              {roadmap ? roadmap.goal : 'Not Started'}
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-display font-extrabold text-white">
                {roadmap ? roadmap.progress_percentage : '—'}
              </span>
              {roadmap && <span className="text-sm text-slate-500 font-medium">%</span>}
            </div>
            {roadmap && (
              <div className="w-full bg-slate-950 rounded-full h-1.5 mt-3 overflow-hidden border border-slate-900">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${roadmap.progress_percentage || 0}%` }}
                />
              </div>
            )}
          </div>

          {/* Skills widget */}
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/30 p-4.5 shadow-md">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                Active Skills
              </span>
              <BookOpen className="w-4.5 h-4.5 text-rose-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-display font-extrabold text-white">
                {activeSkillsCount}
              </span>
              <span className="text-sm text-slate-500 font-medium">tracked</span>
            </div>
            {recommendedCount > 0 && (
              <div className="text-xs text-rose-400 mt-2 font-medium">
                🪐 {recommendedCount} recommendations pending
              </div>
            )}
          </div>

          {/* Applications widget */}
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/30 p-4.5 shadow-md">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                Applications
              </span>
              <Briefcase className="w-4.5 h-4.5 text-blue-400" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-display font-extrabold text-white">
                {applications.length}
              </span>
              <span className="text-sm text-slate-500 font-medium">tracked jobs</span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
