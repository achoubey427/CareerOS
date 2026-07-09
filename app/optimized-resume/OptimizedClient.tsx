'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

interface OptimizedResume {
  user_id: string;
  original_resume: string;
  optimized_resume: string;
  ats_before: number;
  ats_after: number;
  optimization_score: number;
  ats_improvements: string[];
  created_at: string;
}

interface OptimizedClientProps {
  data: OptimizedResume;
}

export default function OptimizedClient({ data }: OptimizedClientProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copying, setCopying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const handleDownload = () => {
    setDownloading(true);
    try {
      const element = document.createElement('a');
      const file = new Blob([data.optimized_resume], { type: 'text/plain;charset=utf-8' });
      element.href = URL.createObjectURL(file);
      element.download = 'optimized-resume.txt';
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
    } catch (err) {
      console.error('Failed to download optimized resume:', err);
    } finally {
      setTimeout(() => setDownloading(false), 800);
    }
  };

  const handleDownloadPdf = async () => {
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

      const lines = data.optimized_resume.split('\n');
      let y = margin;
      
      const bodyFontSize = 10;
      const bodyLineHeight = 14;
      const headingFontSize = 12.5;
      const headingLineHeight = 18;

      const isHeading = (text: string): boolean => {
        const clean = text.trim().toLowerCase().replace(/:$/, '');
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
        if (isHeading(line)) {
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

          doc.text(line, margin, y);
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

      doc.save('optimized-resume.pdf');
    } catch (err) {
      console.error('Failed to generate PDF:', err);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleCopy = async () => {
    setCopying(true);
    setCopyFeedback(null);
    try {
      if (!navigator.clipboard) {
        throw new Error('Clipboard API not supported in this browser.');
      }
      await navigator.clipboard.writeText(data.optimized_resume);
      setCopied(true);
      setCopyFeedback({ type: 'success', message: 'Optimized resume copied to clipboard.' });
      setTimeout(() => {
        setCopied(false);
        setCopyFeedback(null);
      }, 2500);
    } catch (err: any) {
      console.error('Failed to copy optimized resume:', err);
      setCopyFeedback({ type: 'error', message: 'Clipboard access failed.' });
      setTimeout(() => setCopyFeedback(null), 3000);
    } finally {
      setCopying(false);
    }
  };

  const isPositiveDelta = data.optimization_score >= 0;
  const deltaText = isPositiveDelta ? `+${data.optimization_score}` : `${data.optimization_score}`;

  return (
    <div className="min-h-screen bg-space text-white relative py-12 px-4 sm:px-6 lg:px-8">
      {/* Cyber Grid Background */}
      <div className="fixed inset-0 cyber-grid-animated opacity-15 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,rgba(6,182,212,0.06),transparent)] pointer-events-none" />

      <div className="max-w-6xl mx-auto relative z-10">
        
        {/* Navigation & Header */}
        <div className="flex items-center justify-between mb-8">
          <Link
            href="/analysis"
            className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-cyan-400 transition-colors no-min"
          >
            ← Back to Analysis
          </Link>
          <div className="flex items-center gap-2 glass rounded-full px-3 py-1 border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[10px] text-slate-400 font-mono">OPTIMIZATION TERMINAL</span>
          </div>
        </div>

        {/* Top Summary Card (HUD Metric Display) */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="glass-card rounded-2xl p-6 mb-8 relative overflow-hidden hologram-panel"
          style={{ borderColor: 'rgba(6,182,212,0.25)' }}
        >
          <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(6,182,212,0.6)' }} />
          <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(6,182,212,0.6)' }} />

          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <h1 className="font-display font-bold text-2xl text-white mb-1">
                ATS Optimization Summary
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm">
                Compare your original content with the rewritten ATS-optimized layout.
              </p>
            </div>

            {/* Score Delta Display */}
            <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-10">
              <div className="flex items-baseline gap-2">
                <div className="text-center">
                  <span className="text-[10px] text-slate-500 block font-mono uppercase tracking-wider">Original ATS Score</span>
                  <span className="text-2xl font-bold font-mono text-slate-400">{data.ats_before}%</span>
                </div>
                <span className="text-slate-500 font-mono text-lg">→</span>
                <div className="text-center">
                  <span className="text-[10px] text-cyan-400 block font-mono uppercase tracking-wider">Optimized ATS Score</span>
                  <span className="text-3xl font-extrabold font-mono text-cyan-400">{data.ats_after}%</span>
                </div>
              </div>

              {/* Delta Badge */}
              <div
                className="px-4 py-2.5 rounded-xl border flex flex-col items-center justify-center font-mono"
                style={{
                  background: isPositiveDelta ? 'rgba(52,211,153,0.05)' : 'rgba(239,68,68,0.05)',
                  borderColor: isPositiveDelta ? 'rgba(52,211,153,0.3)' : 'rgba(239,68,68,0.3)'
                }}
              >
                <span className="text-[9px] text-slate-500 uppercase tracking-widest mb-0.5">Improvement Score</span>
                <span className={`text-xl sm:text-2xl font-bold ${isPositiveDelta ? 'text-emerald-400' : 'text-red-400'}`}>
                  {deltaText}
                </span>
                <span className="text-[9px] text-slate-500 uppercase tracking-widest mt-0.5">ATS Improvement</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Side-by-Side Comparison Panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          
          {/* Left panel: Original Resume */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col"
            style={{ borderColor: 'rgba(255,255,255,0.06)' }}
          >
            <div className="hud-corner hud-corner-tl" />
            <div className="hud-corner hud-corner-br" />
            <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-3">
              <span className="text-sm font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-500" /> Original Resume
              </span>
              <span className="text-[10px] text-slate-600 font-mono">READ-ONLY SOURCE</span>
            </div>

            <textarea
              readOnly
              value={data.original_resume}
              className="w-full h-[450px] bg-transparent border-0 text-slate-400 font-mono text-xs leading-relaxed focus:ring-0 focus:outline-none resize-none overflow-y-auto"
            />
          </motion.div>

          {/* Right panel: Optimized Resume */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col"
            style={{ borderColor: 'rgba(6,182,212,0.2)' }}
          >
            <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(6,182,212,0.4)' }} />
            <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(6,182,212,0.4)' }} />
            <div className="flex items-center justify-between mb-4 border-b border-cyan-500/10 pb-3">
              <span className="text-sm font-semibold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" /> Optimized Resume
              </span>
              <span className="text-[10px] text-cyan-500 font-mono">ATS-REWRITTEN</span>
            </div>

            <textarea
              readOnly
              value={data.optimized_resume}
              className="w-full h-[450px] bg-transparent border-0 text-white font-mono text-xs leading-relaxed focus:ring-0 focus:outline-none resize-none overflow-y-auto"
            />
          </motion.div>

        </div>

        {/* ATS Improvements details & Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left/Middle Column: ATS Improvements Board */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="lg:col-span-2 glass-card rounded-2xl p-6 relative overflow-hidden"
            style={{ borderColor: 'rgba(255,255,255,0.06)' }}
          >
            <div className="hud-corner hud-corner-tl" />
            <div className="hud-corner hud-corner-br" />
            <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> ATS Audit Checklist & Improvements
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {data.ats_improvements.map((improvement, index) => (
                <div
                  key={index}
                  className="p-3.5 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.02] hover:border-emerald-500/20 transition-all duration-300 flex items-start gap-3"
                >
                  <span className="text-emerald-400 font-bold text-sm mt-0.5">✓</span>
                  <span className="text-slate-300 text-xs sm:text-sm leading-relaxed">{improvement}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right Column: Download & Action Panel */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="lg:col-span-1 glass-card rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between"
            style={{ borderColor: 'rgba(255,255,255,0.06)' }}
          >
            <div className="hud-corner hud-corner-tl" />
            <div className="hud-corner hud-corner-br" />

            <div>
              <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-2">Export Tools</h3>
              <p className="text-slate-500 text-xs leading-relaxed">
                Download your optimized resume as a clean plain text file (`.txt`), which is recommended for direct copy-pasting into ATS applications to bypass document formatting filters.
              </p>
            </div>

            <div className="space-y-3 pt-6 lg:pt-0">
              {/* Copy Optimized Resume Button */}
              <button
                onClick={handleCopy}
                disabled={copying}
                className="w-full py-4 rounded-xl font-bold text-sm text-white transition-all duration-300 flex items-center justify-center gap-2 border border-white/10 hover:border-cyan-500/30 hover:bg-cyan-500/5 disabled:opacity-50"
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                }}
              >
                {copied ? (
                  <>
                    <span className="text-emerald-400">✓</span>
                    <span className="text-emerald-400 font-semibold">Copied ✓</span>
                  </>
                ) : (
                  <>
                    <span className="text-base">📋</span>
                    <span>Copy Optimized Resume</span>
                  </>
                )}
              </button>

              {/* Download Optimized Resume PDF Button */}
              <button
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="w-full py-4 rounded-xl font-bold text-sm text-white transition-all duration-300 flex items-center justify-center gap-2 border border-violet-500/30 shadow-lg shadow-violet-500/10 disabled:opacity-50"
                style={{
                  background: 'linear-gradient(135deg, #8b5cf6, #ec4899)',
                }}
              >
                {downloadingPdf ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span>Generating PDF...</span>
                  </>
                ) : (
                  <>
                    <span className="text-base">📄</span>
                    <span>Download Optimized Resume (.pdf)</span>
                  </>
                )}
              </button>

              {/* Download Optimized Resume Button */}
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="w-full py-4 rounded-xl font-bold text-sm text-white transition-all duration-300 flex items-center justify-center gap-2 border border-cyan-500/30 shadow-lg shadow-cyan-500/10 disabled:opacity-50"
                style={{
                  background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
                }}
              >
                {downloading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <span>Downloading...</span>
                  </>
                ) : (
                  <>
                    <span className="text-base">📥</span>
                    <span>Download Optimized Resume (.txt)</span>
                  </>
                )}
              </button>

              {/* Copy Feedback Alert Message */}
              <AnimatePresence>
                {copyFeedback && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className={`text-xs font-mono text-center pt-1 font-semibold ${
                      copyFeedback.type === 'success' ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {copyFeedback.message}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

        </div>

      </div>
    </div>
  );
}
