'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

interface TailoredResume {
  id: string;
  job_match_id: string;
  original_resume: string;
  tailored_resume: string;
  ats_before: number;
  ats_after: number;
  optimization_score: number;
  keywords_added: string[];
  keywords_missing: string[];
  optimization_summary: string;
  status: 'generating' | 'completed' | 'failed';
  generation_source: 'gemini' | 'cached' | 'regenerated';
  source_match_created_at: string;
  created_at: string;
}

interface JobMatch {
  id: string;
  job_title: string;
  company_name: string;
  job_description: string;
  match_score: number;
  match_grade: string;
  skills_score: number;
  experience_score: number;
  education_score: number;
  keyword_score: number;
  matching_keywords: string[];
  missing_keywords: string[];
  critical_missing_keywords: string[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  optimized_for_job: boolean;
  created_at: string;
  tailored_resumes?: TailoredResume[];
}

interface JobMatchClientProps {
  hasResume: boolean;
  initialMatches: JobMatch[];
  analysisId?: string;
  resumeFileName?: string;
}

export default function JobMatchClient({ hasResume, initialMatches, analysisId, resumeFileName }: JobMatchClientProps) {
  const [matches, setMatches] = useState<JobMatch[]>(initialMatches);
  const [selectedMatch, setSelectedMatch] = useState<JobMatch | null>(
    initialMatches.length > 0 ? initialMatches[0] : null
  );

  const router = useRouter();
  const [tracking, setTracking] = useState(false);
  const [trackingError, setTrackingError] = useState<string | null>(null);

  const handleTrackApplication = async () => {
    if (!selectedMatch) return;
    setTracking(true);
    setTrackingError(null);

    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_name: selectedMatch.company_name,
          job_title: selectedMatch.job_title,
          job_description: selectedMatch.job_description,
          status: 'Applied',
          job_match_id: selectedMatch.id,
          resume_analysis_id: analysisId || null,
          resume_snapshot_name: resumeFileName || null
        })
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Failed to track application.');
      }

      router.push('/applications');
    } catch (err: any) {
      setTrackingError(err.message || 'An unexpected error occurred.');
    } finally {
      setTracking(false);
    }
  };

  const [jobTitle, setJobTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);

  // Feature 4: Tailored Resume States
  const [activeTab, setActiveTab] = useState<'match' | 'tailored'>('match');
  const [tailoring, setTailoring] = useState(false);
  const [tailorLoaderText, setTailorLoaderText] = useState('Tailoring Resume for Job...');
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [tailorCopyFeedback, setTailorCopyFeedback] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const matchId = params.get('matchId');
    const tab = params.get('tab');
    if (matchId) {
      const found = matches.find((m) => m.id === matchId);
      if (found) {
        setSelectedMatch(found);
        if (tab === 'tailored') {
          setActiveTab('tailored');
        }
      }
    }
  }, [matches]);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Form Submission Handler
  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim() || !companyName.trim() || !jobDescription.trim()) return;

    setAnalyzing(true);
    setError(null);

    try {
      const response = await fetch('/api/job-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_title: jobTitle,
          company_name: companyName,
          job_description: jobDescription,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to complete job match evaluation.');
      }

      // Prepend to match history list
      const newMatch: JobMatch = result.match;
      const updated = [newMatch, ...matches].slice(0, 20); // Keep max 20 records
      setMatches(updated);
      setSelectedMatch(newMatch);

      // Reset form fields
      setJobTitle('');
      setCompanyName('');
      setJobDescription('');
    } catch (err: any) {
      setError(err.message || 'An unexpected evaluation error occurred.');
    } finally {
      setAnalyzing(false);
    }
  };

  // Clipboard Copier for Job Description
  const handleCopyDescription = async () => {
    if (!selectedMatch) return;
    try {
      await navigator.clipboard.writeText(selectedMatch.job_description);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    } catch (err) {
      console.error('Failed to copy job description:', err);
    }
  };

  // Select historical match and reset tab
  const handleSelectMatch = (match: JobMatch) => {
    setSelectedMatch(match);
    setActiveTab('match');
    setTailorError(null);
  };

  // Feature 4: Tailor resume trigger API handler
  const handleTailorResume = async (isRegenerate = false) => {
    if (!selectedMatch) return;
    setTailoring(true);
    setTailorLoaderText(isRegenerate ? 'Regenerating Tailored Resume...' : 'Tailoring Resume for Job...');
    setTailorError(null);

    try {
      const response = await fetch('/api/tailor-resume', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({
           job_match_id: selectedMatch.id,
           regenerate: isRegenerate,
         }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to tailor resume.');
      }

      const newTailored: TailoredResume = result.tailoredResume;

      // Update matches list and selectedMatch state
      const updatedMatches = matches.map((m) => {
        if (m.id === selectedMatch.id) {
          return {
            ...m,
            tailored_resumes: [newTailored]
          };
        }
        return m;
      });

      setMatches(updatedMatches);
      setSelectedMatch({
        ...selectedMatch,
        tailored_resumes: [newTailored]
      });
    } catch (err: any) {
      setTailorError(err.message || 'An unexpected error occurred during tailoring.');
    } finally {
      setTailoring(false);
    }
  };

  // Clipboard Copier for Tailored Resume text
  const handleCopyTailored = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setTailorCopyFeedback(true);
      setTimeout(() => setTailorCopyFeedback(false), 2500);
    } catch (err) {
      console.error('Failed to copy tailored resume:', err);
    }
  };

  // TXT file downloader helper
  const handleDownloadTXT = (text: string, title: string) => {
    const element = document.createElement("a");
    const file = new Blob([text], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `${title.toLowerCase().replace(/\s+/g, '-')}-tailored-resume.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // PDF file downloader helper using jsPDF
  const handleDownloadPdf = async (tailoredText: string, jobTitle: string) => {
    setDownloadingPdf(true);
    try {
      const { jsPDF } = await import('jspdf');
      
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'pt',
        format: 'letter'
      });

      const pageHeight = doc.internal.pageSize.getHeight();
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 54; // 0.75 in = 54 pt
      const maxLineWidth = pageWidth - margin * 2;

      const lines = tailoredText.split('\n');
      let y = margin;
      
      const bodyFontSize = 10;
      const bodyLineHeight = 14;
      const headingFontSize = 12.5;
      const headingLineHeight = 18;

      const isHeading = (text: string): boolean => {
        const clean = text.trim().toLowerCase().replace(/:$/, '').replace(/^#+\s+/, '');
        const headings = [
          'summary',
          'skills',
          'projects',
          'experience',
          'education',
          'certifications',
          'work experience',
          'professional experience',
          'employment history',
          'key skills',
          'technical skills',
          'certifications & licenses'
        ];
        return headings.includes(clean);
      };

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        // Handle empty lines
        if (line.trim() === '') {
          y += bodyLineHeight * 0.8;
          continue;
        }

        // Check if this line is a heading
        const isHeader = isHeading(line) || line.trim().startsWith('#');
        if (isHeader) {
          // Add extra spacing before the heading (if not at the start of a page)
          if (y > margin) {
            y += 12;
          }

          // Check if heading fits on current page, else push to next page
          if (y + headingLineHeight + bodyLineHeight * 2 > pageHeight - margin) {
            doc.addPage();
            y = margin;
          }

          doc.setFont('Helvetica', 'Bold');
          doc.setFontSize(headingFontSize);
          doc.setTextColor(0, 0, 0);

          // Strip markdown headers symbols for PDF presentation
          const cleanHeading = line.replace(/^#+\s+/, '');
          doc.text(cleanHeading, margin, y);
          y += headingLineHeight + 4; // spacing after heading
        } else {
          // Standard body line
          doc.setFont('Helvetica', 'normal');
          doc.setFontSize(bodyFontSize);
          doc.setTextColor(51, 51, 51); // slightly soft black for better reading

          const wrappedLines = doc.splitTextToSize(line, maxLineWidth);
          for (const wrappedLine of wrappedLines) {
            // Check page boundary
            if (y + bodyLineHeight > pageHeight - margin) {
              doc.addPage();
              y = margin;
            }
            doc.text(wrappedLine, margin, y);
            y += bodyLineHeight;
          }
        }
      }

      doc.save(`${jobTitle.toLowerCase().replace(/\s+/g, '-')}-tailored-resume.pdf`);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Format creation dates
  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) {
      return 'N/A';
    }
  };

  // Match Grade styling helper
  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'Excellent Match':
        return { text: 'text-emerald-400', border: 'border-emerald-500/30', bg: 'bg-emerald-500/5', dot: 'bg-emerald-400' };
      case 'Good Match':
        return { text: 'text-cyan-400', border: 'border-cyan-500/30', bg: 'bg-cyan-500/5', dot: 'bg-cyan-400' };
      case 'Moderate Match':
        return { text: 'text-amber-400', border: 'border-amber-500/30', bg: 'bg-amber-500/5', dot: 'bg-amber-400' };
      default:
        return { text: 'text-red-400', border: 'border-red-500/30', bg: 'bg-red-500/5', dot: 'bg-red-400' };
    }
  };

  const activeGrade = selectedMatch ? getGradeColor(selectedMatch.match_grade) : null;

  return (
    <div className="min-h-screen bg-space text-white relative py-12 px-4 sm:px-6 lg:px-8">
      {/* Cyber Grid Background */}
      <div className="fixed inset-0 cyber-grid-animated opacity-15 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,rgba(139,92,246,0.06),transparent)] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Navigation & Header */}
        <div className="flex items-center justify-between mb-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-cyan-400 transition-colors no-min"
          >
            ← Back to Dashboard
          </Link>
          <div className="flex items-center gap-2 glass rounded-full px-3 py-1 border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] text-slate-400 font-mono">MATCH INTEGRATION NODE</span>
          </div>
        </div>

        {/* Loading overlays */}
        <AnimatePresence>
          {analyzing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-space/85 backdrop-blur-md z-50 flex flex-col items-center justify-center gap-4"
            >
              <svg className="w-12 h-12 animate-spin text-emerald-400 mb-2" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <h2 className="text-xl font-bold font-display text-white">Evaluating Resume Context</h2>
              <p className="text-sm font-mono text-cyan-400 animate-pulse">Analyzing ATS Match...</p>
            </motion.div>
          )}
          {tailoring && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-space/85 backdrop-blur-md z-50 flex flex-col items-center justify-center gap-4"
            >
              <svg className="w-12 h-12 animate-spin text-cyan-400 mb-2" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <h2 className="text-xl font-bold font-display text-white">Generative Alchemist Node</h2>
              <p className="text-sm font-mono text-cyan-400 animate-pulse">{tailorLoaderText}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {!hasResume ? (
          // Empty State: No resume uploaded
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto glass-card rounded-2xl p-8 border border-white/10 text-center relative overflow-hidden"
          >
            <div className="hud-corner hud-corner-tl" />
            <div className="hud-corner hud-corner-br" />
            <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-3xl mx-auto mb-6">
              📄
            </div>
            <h2 className="font-display font-bold text-2xl mb-3">Resume Required</h2>
            <p className="text-slate-400 text-sm leading-relaxed mb-6">
              To match your qualifications against target job descriptions, you must first upload your resume and run an initial AI analysis to parse its content.
            </p>
            <Link
              href="/profile"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl font-bold text-sm text-white transition-all duration-300 border border-cyan-500/30 shadow-lg shadow-cyan-500/10"
              style={{
                background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
              }}
            >
              Upload Resume Now
            </Link>
          </motion.div>
        ) : (
          // Main layout: Left sidebar history & Right details/matching form
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            
            {/* Sidebar matches history list */}
            <div className="lg:col-span-1 space-y-4">
              <div className="glass-card rounded-2xl p-5 border border-white/5 relative overflow-hidden flex flex-col h-[650px]">
                <div className="hud-corner hud-corner-tl" />
                <div className="hud-corner hud-corner-br" />
                
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest border-b border-white/5 pb-3 mb-3">
                  Match History ({matches.length}/20)
                </h3>

                <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {matches.length === 0 ? (
                    <div className="text-center text-xs text-slate-600 py-10">
                      No matching records yet. Submit a job description below.
                    </div>
                  ) : (
                    matches.map((item) => {
                      const isActive = selectedMatch?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleSelectMatch(item)}
                          className={`w-full text-left p-3 rounded-xl border transition-all duration-200 flex flex-col gap-1.5 ${
                            isActive
                              ? 'bg-white/[0.04] border-cyan-500/40 shadow-lg shadow-cyan-500/5'
                              : 'bg-transparent border-white/5 hover:bg-white/[0.01] hover:border-white/10'
                          }`}
                        >
                          <div className="font-semibold text-xs text-white truncate max-w-[190px]">
                            {item.job_title}
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                            <span className="truncate max-w-[100px]">{item.company_name}</span>
                            <span>{formatDate(item.created_at)}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold text-cyan-400 font-mono">
                              Score: {item.match_score}%
                            </span>
                            <span className="text-[8px] px-1.5 py-0.5 rounded bg-white/5 text-slate-400">
                              {item.match_grade.split(' ')[0]}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="border-t border-white/5 pt-3 mt-3">
                  <button
                    onClick={() => setSelectedMatch(null)}
                    className="w-full py-2.5 rounded-lg border border-white/10 bg-white/[0.02] hover:bg-white/[0.04] hover:border-cyan-500/30 text-xs font-semibold text-center transition-all duration-200"
                  >
                    + New Evaluation
                  </button>
                </div>
              </div>
            </div>

            {/* Right content window */}
            <div className="lg:col-span-3 space-y-6">
              {error && (
                <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/5 text-sm text-red-400 relative overflow-hidden">
                  <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(239, 68, 68, 0.4)' }} />
                  ⚠️ {error}
                </div>
              )}

              {selectedMatch === null ? (
                // Evaluation Form Mode
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-card rounded-2xl p-6 border border-white/5 relative overflow-hidden"
                >
                  <div className="hud-corner hud-corner-tl" />
                  <div className="hud-corner hud-corner-br" />

                  <div className="mb-6">
                    <h2 className="font-display font-bold text-xl text-white mb-1">
                      New Job Match Evaluation
                    </h2>
                    <p className="text-slate-400 text-xs sm:text-sm">
                      Compare your resume against any job description to evaluate ATS search compatibility and keyword gaps.
                    </p>
                  </div>

                  <form onSubmit={handleAnalyze} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-400 text-[10px] font-mono uppercase tracking-wider mb-2">
                          Job Title
                        </label>
                        <input
                          type="text"
                          required
                          value={jobTitle}
                          onChange={(e) => setJobTitle(e.target.value)}
                          placeholder="e.g. Senior Software Engineer"
                          className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-400 text-[10px] font-mono uppercase tracking-wider mb-2">
                          Company Name
                        </label>
                        <input
                          type="text"
                          required
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder="e.g. Acme Corp"
                          className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-slate-400 text-[10px] font-mono uppercase tracking-wider mb-2">
                        Job Description
                      </label>
                      <textarea
                        required
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        placeholder="Paste the full qualifications and responsibilities text here..."
                        className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors text-sm h-64 resize-none leading-relaxed"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={analyzing}
                      className="w-full py-4 rounded-xl font-bold text-sm text-white transition-all duration-300 flex items-center justify-center gap-2 border border-cyan-500/30 shadow-lg shadow-cyan-500/10 disabled:opacity-50"
                      style={{
                        background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
                      }}
                    >
                      🚀 Run Match Analysis
                    </button>
                  </form>
                </motion.div>
              ) : (
                // Evaluation Results Dashboard Mode
                <motion.div
                  key={selectedMatch.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  {/* Top HUD metrics card */}
                  <div
                    className="glass-card rounded-2xl p-6 relative overflow-hidden"
                    style={{ borderColor: 'rgba(139,92,246,0.2)' }}
                  >
                    <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(139,92,246,0.5)' }} />
                    <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(139,92,246,0.5)' }} />

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div>
                        <h2 className="font-display font-bold text-xl text-white mb-1">
                          {selectedMatch.job_title}
                        </h2>
                        <div className="flex items-center gap-2 text-slate-400 text-xs sm:text-sm">
                          <span className="font-semibold text-cyan-400">{selectedMatch.company_name}</span>
                          <span>•</span>
                          <span>Evaluated on {formatDate(selectedMatch.created_at)}</span>
                        </div>
                      </div>

                      {/* Match Score HUD & Grade */}
                      <div className="flex items-center gap-5">
                        <div className="relative w-24 h-24 flex items-center justify-center flex-shrink-0">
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
                              animate={{ strokeDashoffset: 276 - (276 * selectedMatch.match_score) / 100 }}
                              transition={{ duration: 1 }}
                            />
                          </svg>
                          <div className="absolute flex flex-col items-center">
                            <span className="text-xl font-bold font-mono text-violet-400">
                              {selectedMatch.match_score}%
                            </span>
                            <span className="text-[8px] text-slate-500 uppercase tracking-widest">Match</span>
                          </div>
                        </div>

                        {activeGrade && (
                          <div className={`px-4 py-2.5 rounded-xl border flex flex-col items-center justify-center font-mono ${activeGrade.bg} ${activeGrade.border}`}>
                            <span className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${activeGrade.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${activeGrade.dot}`} />
                              {selectedMatch.match_grade}
                            </span>
                            <span className="text-[8px] text-slate-500 uppercase tracking-widest mt-1">ATS Grade</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Subscore dashboard block */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-white/5 pt-5 mt-5">
                      <div>
                        <span className="text-[9px] text-slate-500 block uppercase tracking-wider font-mono">Skills (40%)</span>
                        <span className="text-sm font-semibold font-mono text-cyan-400">{selectedMatch.skills_score}%</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 block uppercase tracking-wider font-mono">Experience (30%)</span>
                        <span className="text-sm font-semibold font-mono text-violet-400">{selectedMatch.experience_score}%</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 block uppercase tracking-wider font-mono">Education (10%)</span>
                        <span className="text-sm font-semibold font-mono text-emerald-400">{selectedMatch.education_score}%</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-slate-500 block uppercase tracking-wider font-mono">Keywords (20%)</span>
                        <span className="text-sm font-semibold font-mono text-pink-400">{selectedMatch.keyword_score}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Tab Switcher */}
                  <div className="flex gap-2 border-b border-white/5 pb-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('match')}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all duration-200 ${
                        activeTab === 'match'
                          ? 'bg-white/10 text-white border border-white/15'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      📊 Match Analysis
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('tailored')}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all duration-200 flex items-center gap-1.5 ${
                        activeTab === 'tailored'
                          ? 'bg-white/10 text-white border border-white/15'
                          : 'text-slate-400 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      ✨ Tailored Resume
                      {selectedMatch.tailored_resumes && selectedMatch.tailored_resumes.length > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                      )}
                    </button>
                  </div>

                  {activeTab === 'match' ? (
                    <div className="space-y-6">
                      {/* Keywords analysis block */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {/* Matching Keywords */}
                        <div className="glass-card rounded-2xl p-5 border border-white/5 relative overflow-hidden">
                          <div className="hud-corner hud-corner-tl" />
                          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Matching Keywords ({selectedMatch.matching_keywords.length})
                          </h3>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedMatch.matching_keywords.length === 0 ? (
                              <span className="text-xs text-slate-600">None detected.</span>
                            ) : (
                              selectedMatch.matching_keywords.map((tag, idx) => (
                                <span key={idx} className="px-2.5 py-1 rounded-lg text-xs font-mono border border-emerald-500/10 bg-emerald-500/5 text-emerald-300">
                                  {tag}
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        {/* Missing Keywords */}
                        <div className="glass-card rounded-2xl p-5 border border-white/5 relative overflow-hidden">
                          <div className="hud-corner hud-corner-tl" />
                          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Missing Keywords ({selectedMatch.missing_keywords.length})
                          </h3>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedMatch.missing_keywords.length === 0 ? (
                              <span className="text-xs text-slate-600">None detected.</span>
                            ) : (
                              selectedMatch.missing_keywords.map((tag, idx) => (
                                <span key={idx} className="px-2.5 py-1 rounded-lg text-xs font-mono border border-amber-500/10 bg-amber-500/5 text-amber-300">
                                  {tag}
                                </span>
                              ))
                            )}
                          </div>
                        </div>

                        {/* Critical Omitted Keywords */}
                        <div className="glass-card rounded-2xl p-5 border border-white/5 relative overflow-hidden">
                          <div className="hud-corner hud-corner-tl" />
                          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" /> Critical Omitted ({selectedMatch.critical_missing_keywords.length})
                          </h3>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedMatch.critical_missing_keywords.length === 0 ? (
                              <span className="text-xs text-slate-600">None detected.</span>
                            ) : (
                              selectedMatch.critical_missing_keywords.map((tag, idx) => (
                                <span key={idx} className="px-2.5 py-1 rounded-lg text-xs font-mono border border-red-500/20 bg-red-500/5 text-red-300 animate-pulse">
                                  {tag}
                                </span>
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Strengths & Weaknesses */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Strengths */}
                        <div className="glass-card rounded-2xl p-5 border border-white/5 relative overflow-hidden">
                          <div className="hud-corner hud-corner-tl" />
                          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Key Alignments
                          </h3>
                          <ul className="space-y-3">
                            {selectedMatch.strengths.map((item, idx) => (
                              <li key={idx} className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed">
                                <span className="text-emerald-400 font-bold">✓</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Weaknesses */}
                        <div className="glass-card rounded-2xl p-5 border border-white/5 relative overflow-hidden">
                          <div className="hud-corner hud-corner-tl" />
                          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Gaps & Weaknesses
                          </h3>
                          <ul className="space-y-3">
                            {selectedMatch.weaknesses.map((item, idx) => (
                              <li key={idx} className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed">
                                <span className="text-amber-400 font-bold">⚠️</span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Recommendations */}
                      <div className="glass-card rounded-2xl p-5 border border-white/5 relative overflow-hidden">
                        <div className="hud-corner hud-corner-tl" />
                        <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-violet-400" /> Tailoring Action Plan
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {selectedMatch.recommendations.map((item, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.02] transition-colors flex items-start gap-3"
                            >
                              <div className="w-5 h-5 rounded-full bg-violet-500/10 border border-violet-500/30 flex items-center justify-center text-[10px] font-mono text-violet-400 flex-shrink-0">
                                {idx + 1}
                              </div>
                              <span className="text-xs text-slate-300 leading-relaxed">{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Action Bar */}
                      <div className="flex flex-wrap items-center gap-3 border-t border-white/5 pt-4">
                        <button
                          type="button"
                          onClick={handleCopyDescription}
                          className="px-5 py-3 rounded-xl border border-white/10 hover:border-cyan-500/30 hover:bg-cyan-500/5 text-xs font-bold text-white transition-all flex items-center gap-2 no-min"
                          style={{ background: 'rgba(255,255,255,0.02)' }}
                        >
                          {copyFeedback ? (
                            <>
                              <span className="text-emerald-400">✓</span>
                              <span className="text-emerald-400">Description Copied</span>
                            </>
                          ) : (
                            <>
                              <span>📋</span>
                              <span>Copy Job Description</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleTailorResume(false)}
                          className="px-5 py-3 rounded-xl border border-cyan-500/30 hover:border-cyan-500/50 hover:bg-cyan-500/10 text-xs font-bold text-cyan-400 transition-all flex items-center gap-2 no-min"
                          style={{ background: 'rgba(6,182,212,0.05)' }}
                        >
                          <span>✨</span>
                          <span>Tailor Resume for This Job</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleTrackApplication}
                          disabled={tracking}
                          className="px-5 py-3 rounded-xl border border-pink-500/30 hover:border-pink-500/50 hover:bg-pink-500/10 text-xs font-bold text-pink-400 transition-all flex items-center gap-2 no-min disabled:opacity-50"
                          style={{ background: 'rgba(236,72,153,0.05)' }}
                        >
                          {tracking ? (
                            <>
                              <span className="animate-spin text-pink-400">⏳</span>
                              <span>Tracking application...</span>
                            </>
                          ) : (
                            <>
                              <span>💼</span>
                              <span>Track Application</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedMatch(null)}
                          className="px-5 py-3 rounded-xl border border-white/10 hover:border-violet-500/30 hover:bg-violet-500/5 text-xs font-semibold text-slate-400 hover:text-white transition-all ml-auto no-min"
                          style={{ background: 'rgba(255,255,255,0.01)' }}
                        >
                          + New Evaluation
                        </button>
                      </div>
                      {trackingError && (
                        <div className="text-xs text-red-400 font-mono mt-2 pl-2">
                          ⚠️ {trackingError}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {tailorError && (
                        <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/5 text-sm text-red-400 relative overflow-hidden">
                          <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(239, 68, 68, 0.4)' }} />
                          ⚠️ {tailorError}
                        </div>
                      )}

                      {!selectedMatch.tailored_resumes || selectedMatch.tailored_resumes.length === 0 ? (
                        // CTA to Tailor Resume
                        <div className="glass-card rounded-2xl p-8 border border-white/5 text-center relative overflow-hidden">
                          <div className="hud-corner hud-corner-tl" />
                          <div className="hud-corner hud-corner-br" />
                          <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-2xl mx-auto mb-4">
                            ✨
                          </div>
                          <h3 className="font-display font-bold text-lg mb-2">Tailor Your Resume</h3>
                          <p className="text-slate-400 text-xs sm:text-sm max-w-md mx-auto mb-6 leading-relaxed">
                            Generate a customized version of your resume optimized for this specific job description. Rephrases descriptions and highlights matching skills without fabricating experience.
                          </p>
                          <button
                            type="button"
                            onClick={() => handleTailorResume(false)}
                            className="px-6 py-3 rounded-xl font-bold text-xs text-white transition-all border border-cyan-500/30 shadow-lg shadow-cyan-500/10 hover:shadow-cyan-500/20"
                            style={{
                              background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
                            }}
                          >
                            Generate Tailored Resume
                          </button>
                        </div>
                      ) : (
                        // Show Tailored Resume details
                        (() => {
                          const tr = selectedMatch.tailored_resumes[0];
                          if (tr.status === 'generating') {
                            return (
                              <div className="glass-card rounded-2xl p-8 border border-white/5 text-center relative overflow-hidden flex flex-col items-center justify-center gap-4">
                                <svg className="w-10 h-10 animate-spin text-cyan-400" fill="none" viewBox="0 0 24 24">
                                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                </svg>
                                <p className="text-xs font-mono text-cyan-400 animate-pulse">Generation in progress...</p>
                              </div>
                            );
                          }

                          return (
                            <div className="space-y-6">
                              {/* HUD cards */}
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div className="glass-card rounded-2xl p-4 border border-white/5 flex flex-col items-center justify-center font-mono relative overflow-hidden">
                                  <div className="hud-corner hud-corner-tl" />
                                  <span className="text-[9px] text-slate-500 uppercase tracking-widest mb-1">Original Score</span>
                                  <span className="text-xl font-bold text-slate-400">{tr.ats_before}%</span>
                                </div>
                                <div className="glass-card rounded-2xl p-4 border border-cyan-500/20 bg-cyan-500/5 flex flex-col items-center justify-center font-mono relative overflow-hidden">
                                  <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(6,182,212,0.4)' }} />
                                  <span className="text-[9px] text-cyan-400 uppercase tracking-widest mb-1">Tailored Score</span>
                                  <span className="text-xl font-bold text-cyan-300">{tr.ats_after}%</span>
                                </div>
                                <div className={`glass-card rounded-2xl p-4 border flex flex-col items-center justify-center font-mono relative overflow-hidden ${
                                  tr.optimization_score >= 0 
                                    ? 'border-emerald-500/20 bg-emerald-500/5' 
                                    : 'border-red-500/20 bg-red-500/5'
                                }`}>
                                  <div className="hud-corner hud-corner-tl" style={{ borderColor: tr.optimization_score >= 0 ? 'rgba(52,211,153,0.4)' : 'rgba(239,68,68,0.4)' }} />
                                  <span className="text-[9px] text-slate-500 uppercase tracking-widest mb-1">Improvement Score</span>
                                  <span className={`text-xl font-bold ${tr.optimization_score >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                    {tr.optimization_score >= 0 ? '+' : ''}{tr.optimization_score}
                                  </span>
                                </div>
                              </div>

                              {/* Meta Badge */}
                              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[10px] text-slate-500 font-mono bg-white/[0.01] border border-white/5 rounded-xl px-4 py-2.5">
                                <div className="flex items-center gap-1.5">
                                  <span>Draft Status:</span>
                                  <span className="text-emerald-400 font-bold uppercase tracking-wider">COMPLETED</span>
                                  <span>•</span>
                                  <span>Source:</span>
                                  <span className="text-cyan-400 font-bold uppercase tracking-wider">{tr.generation_source}</span>
                                </div>
                                <div>
                                  Aligned with ATS Match evaluation from {formatDate(tr.source_match_created_at)}
                                </div>
                              </div>

                              {/* side-by-side viewports */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[500px]">
                                <div className="flex flex-col h-full bg-white/[0.02] border border-white/5 rounded-2xl p-4 relative overflow-hidden">
                                  <div className="hud-corner hud-corner-tl" />
                                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-2">Original Resume</span>
                                  <div className="flex-1 overflow-auto bg-black/20 rounded-xl p-3 border border-white/5 font-mono text-xs text-slate-400 leading-relaxed whitespace-pre-wrap select-text custom-scrollbar">
                                    {tr.original_resume}
                                  </div>
                                </div>
                                <div className="flex flex-col h-full bg-white/[0.02] border border-cyan-500/15 rounded-2xl p-4 relative overflow-hidden">
                                  <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(6,182,212,0.3)' }} />
                                  <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-wider mb-2">Tailored Resume Draft</span>
                                  <div className="flex-1 overflow-auto bg-black/20 rounded-xl p-3 border border-cyan-500/10 font-mono text-xs text-cyan-300 leading-relaxed whitespace-pre-wrap select-text custom-scrollbar">
                                    {tr.tailored_resume}
                                  </div>
                                </div>
                              </div>

                              {/* Checklists for added/missing keywords */}
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="glass-card rounded-2xl p-5 border border-white/5 relative overflow-hidden">
                                  <div className="hud-corner hud-corner-tl" />
                                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Keywords Highlighted/Added ({tr.keywords_added?.length || 0})
                                  </h3>
                                  <div className="flex flex-wrap gap-1.5">
                                    {!tr.keywords_added || tr.keywords_added.length === 0 ? (
                                      <span className="text-xs text-slate-600">None added or highlighted.</span>
                                    ) : (
                                      tr.keywords_added.map((tag, idx) => (
                                        <span key={idx} className="px-2.5 py-1 rounded-lg text-xs font-mono border border-emerald-500/10 bg-emerald-500/5 text-emerald-300">
                                          {tag}
                                        </span>
                                      ))
                                    )}
                                  </div>
                                </div>
                                <div className="glass-card rounded-2xl p-5 border border-white/5 relative overflow-hidden">
                                  <div className="hud-corner hud-corner-tl" />
                                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Keywords Omitted (No Credentials) ({tr.keywords_missing?.length || 0})
                                  </h3>
                                  <div className="flex flex-wrap gap-1.5">
                                    {!tr.keywords_missing || tr.keywords_missing.length === 0 ? (
                                      <span className="text-xs text-slate-600">All keywords aligned!</span>
                                    ) : (
                                      tr.keywords_missing.map((tag, idx) => (
                                        <span key={idx} className="px-2.5 py-1 rounded-lg text-xs font-mono border border-amber-500/10 bg-amber-500/5 text-amber-300">
                                          {tag}
                                        </span>
                                      ))
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Optimization summary */}
                              <div className="glass-card rounded-2xl p-5 border border-white/5 relative overflow-hidden">
                                <div className="hud-corner hud-corner-tl" />
                                <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                                  <span className="w-1.5 h-1.5 rounded-full bg-violet-400" /> Optimization Summary
                                </h3>
                                <p className="text-xs text-slate-300 leading-relaxed font-mono whitespace-pre-wrap">
                                  {tr.optimization_summary}
                                </p>
                              </div>

                              {/* Actions Bar */}
                              <div className="flex flex-wrap items-center gap-3 border-t border-white/5 pt-4">
                                <button
                                  type="button"
                                  onClick={() => handleTailorResume(true)}
                                  className="px-5 py-3 rounded-xl border border-white/10 hover:border-cyan-500/30 hover:bg-cyan-500/5 text-xs font-bold text-white transition-all flex items-center gap-2 no-min"
                                  style={{ background: 'rgba(255,255,255,0.02)' }}
                                >
                                  <span>🔄</span>
                                  <span>Regenerate Resume</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCopyTailored(tr.tailored_resume)}
                                  className="px-5 py-3 rounded-xl border border-white/10 hover:border-cyan-500/30 hover:bg-cyan-500/5 text-xs font-bold text-white transition-all flex items-center gap-2 no-min"
                                  style={{ background: 'rgba(255,255,255,0.02)' }}
                                >
                                  {tailorCopyFeedback ? (
                                    <>
                                      <span className="text-emerald-400">✓</span>
                                      <span className="text-emerald-400">Copied ✓</span>
                                    </>
                                  ) : (
                                    <>
                                      <span>📋</span>
                                      <span>Copy Resume</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadTXT(tr.tailored_resume, selectedMatch.job_title)}
                                  className="px-5 py-3 rounded-xl border border-white/10 hover:border-cyan-500/30 hover:bg-cyan-500/5 text-xs font-bold text-white transition-all flex items-center gap-2 no-min"
                                  style={{ background: 'rgba(255,255,255,0.02)' }}
                                >
                                  <span>📥</span>
                                  <span>Download TXT</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadPdf(tr.tailored_resume, selectedMatch.job_title)}
                                  disabled={downloadingPdf}
                                  className="px-5 py-3 rounded-xl border border-white/10 hover:border-cyan-500/30 hover:bg-cyan-500/5 text-xs font-bold text-white transition-all flex items-center gap-2 no-min disabled:opacity-50"
                                  style={{ background: 'rgba(255,255,255,0.02)' }}
                                >
                                  <span>{downloadingPdf ? '⌛' : '📄'}</span>
                                  <span>{downloadingPdf ? 'Exporting...' : 'Download PDF'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedMatch(null)}
                                  className="px-5 py-3 rounded-xl border border-white/10 hover:border-violet-500/30 hover:bg-violet-500/5 text-xs font-semibold text-slate-400 hover:text-white transition-all ml-auto no-min"
                                  style={{ background: 'rgba(255,255,255,0.01)' }}
                                >
                                  + New Evaluation
                                </button>
                              </div>
                            </div>
                          );
                        })()
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
