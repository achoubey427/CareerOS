'use client';

import { useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { createClient } from '@/lib/supabase/client';
import { AuthCard } from '@/components/auth/AuthCard';
import { AuthInput } from '@/components/auth/AuthInput';
import type { User } from '@supabase/supabase-js';

interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  university: string | null;
  degree: string | null;
  graduation_year: number | null;
  bio: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  resume_url: string | null;
  resume_file_name: string | null;
  resume_uploaded_at: string | null;
  profile_completion_percentage: number;
}

interface ProfileClientProps {
  user: User;
  profile: Profile;
}

/**
 * ProfileClient — interactive glassmorphism profile manager.
 * Extends profile fields with university, degree, graduation year, bio, links.
 * Real-time client-side completion calculator syncing to database trigger.
 */
export default function ProfileClient({ user, profile }: ProfileClientProps) {
  const router = useRouter();
  const supabase = createClient();

  const [fullName, setFullName] = useState(profile.full_name ?? '');
  const [university, setUniversity] = useState(profile.university ?? '');
  const [degree, setDegree] = useState(profile.degree ?? '');
  const [gradYear, setGradYear] = useState<string>(
    profile.graduation_year ? String(profile.graduation_year) : ''
  );
  const [bio, setBio] = useState(profile.bio ?? '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url ?? '');
  const [githubUrl, setGithubUrl] = useState(profile.github_url ?? '');
  
  // Resume states
  const [resumeUrl, setResumeUrl] = useState(profile.resume_url ?? '');
  const [resumeFileName, setResumeFileName] = useState(profile.resume_file_name ?? '');
  const [resumeUploadedAt, setResumeUploadedAt] = useState(profile.resume_uploaded_at ?? '');
  const [uploadingResume, setUploadingResume] = useState(false);

  // AI Analysis states
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzingStep, setAnalyzingStep] = useState('');

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Client-side real-time completion calculation
  const completionPercentage = useMemo(() => {
    const fields = [
      university,
      degree,
      gradYear,
      bio,
      linkedinUrl,
      githubUrl,
      resumeUrl,
    ];
    const filled = fields.filter((f) => f !== null && f !== undefined && String(f).trim() !== '').length;
    return Math.round((filled * 100) / 7);
  }, [university, degree, gradYear, bio, linkedinUrl, githubUrl, resumeUrl]);

  // View Resume helper (creates a signed URL for private bucket access)
  const handleViewResume = useCallback(async () => {
    if (!resumeUrl) return;
    try {
      const { data, error: err } = await supabase.storage
        .from('resumes')
        .createSignedUrl(resumeUrl, 300); // URL valid for 5 minutes

      if (err) {
        setError(err.message);
      } else if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank');
      }
    } catch {
      setError('Failed to generate resume link.');
    }
  }, [supabase, resumeUrl]);

  // Upload Resume handler
  const handleUploadResume = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      setError('Only PDF documents are allowed.');
      return;
    }

    setUploadingResume(true);
    setError(null);
    setSuccess(false);

    try {
      // 1. Delete previous file if any exists
      if (resumeUrl) {
        await supabase.storage.from('resumes').remove([resumeUrl]);
      }

      // 2. Upload to storage
      const timestamp = Date.now();
      const filePath = `${user.id}/${timestamp}-resume.pdf`;
      const { error: uploadErr } = await supabase.storage
        .from('resumes')
        .upload(filePath, file, { cacheControl: '3600', upsert: true });

      if (uploadErr) {
        setError(uploadErr.message);
        setUploadingResume(false);
        return;
      }

      // 3. Save to database profiles table
      const uploadedTime = new Date().toISOString();
      const { error: dbErr } = await supabase
        .from('profiles')
        .update({
          resume_url: filePath,
          resume_file_name: file.name,
          resume_uploaded_at: uploadedTime,
        })
        .eq('id', user.id);

      if (dbErr) {
        setError(dbErr.message);
        // clean up orphaned file
        await supabase.storage.from('resumes').remove([filePath]);
      } else {
        setResumeUrl(filePath);
        setResumeFileName(file.name);
        setResumeUploadedAt(uploadedTime);
        setSuccess(true);
        router.refresh();
        setTimeout(() => setSuccess(false), 4000);
      }
    } catch {
      setError('An error occurred during resume upload.');
    } finally {
      setUploadingResume(false);
    }
  }, [supabase, user.id, resumeUrl, router]);

  // Delete Resume handler
  const handleDeleteResume = useCallback(async () => {
    if (!resumeUrl) return;
    if (!confirm('Are you sure you want to delete your resume?')) return;

    setUploadingResume(true);
    setError(null);
    setSuccess(false);

    try {
      // 1. Delete from storage
      const { error: removeErr } = await supabase.storage
        .from('resumes')
        .remove([resumeUrl]);

      if (removeErr) {
        setError(removeErr.message);
        setUploadingResume(false);
        return;
      }

      // 2. Clear database profiles columns
      const { error: dbErr } = await supabase
        .from('profiles')
        .update({
          resume_url: null,
          resume_file_name: null,
          resume_uploaded_at: null,
        })
        .eq('id', user.id);

      if (dbErr) {
        setError(dbErr.message);
      } else {
        setResumeUrl('');
        setResumeFileName('');
        setResumeUploadedAt('');
        setSuccess(true);
        router.refresh();
        setTimeout(() => setSuccess(false), 4000);
      }
    } catch {
      setError('Failed to delete resume.');
    } finally {
      setUploadingResume(false);
    }
  }, [supabase, user.id, resumeUrl, router]);

  // AI Resume Analyzer POST request handler
  const handleAnalyze = useCallback(async () => {
    setAnalyzing(true);
    setError(null);
    setSuccess(false);

    // Staggered step updates for visual feedback
    setAnalyzingStep('[1/3] Extracting Resume');
    await new Promise((r) => setTimeout(r, 1200));

    setAnalyzingStep('[2/3] AI Analysis');
    await new Promise((r) => setTimeout(r, 1200));

    setAnalyzingStep('[3/3] Generating Report');

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to complete resume analysis.');
      }

      router.push('/analysis');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred during resume analysis.');
    } finally {
      setAnalyzing(false);
      setAnalyzingStep('');
    }
  }, [router]);

  const handleSave = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    // Basic year validation
    let parsedYear: number | null = null;
    if (gradYear.trim() !== '') {
      parsedYear = parseInt(gradYear, 10);
      if (isNaN(parsedYear) || parsedYear < 1900 || parsedYear > 2100) {
        setError('Please enter a valid graduation year (e.g. 1900 - 2100).');
        setSaving(false);
        return;
      }
    }

    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim() || null,
          university: university.trim() || null,
          degree: degree.trim() || null,
          graduation_year: parsedYear,
          bio: bio.trim() || null,
          linkedin_url: linkedinUrl.trim() || null,
          github_url: githubUrl.trim() || null,
        })
        .eq('id', user.id);

      if (updateError) {
        setError(updateError.message);
      } else {
        setSuccess(true);
        router.refresh();
        // Clear success message after 4s
        setTimeout(() => setSuccess(false), 4000);
      }
    } catch {
      setError('An unexpected error occurred while saving your profile.');
    } finally {
      setSaving(false);
    }
  }, [fullName, university, degree, gradYear, bio, linkedinUrl, githubUrl, supabase, user.id, router]);

  return (
    <div className="min-h-screen bg-space text-white relative py-12 px-4 sm:px-6 lg:px-8">
      {/* Cyber Grid Background */}
      <div className="fixed inset-0 cyber-grid-animated opacity-15 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_40%_at_50%_0%,rgba(6,182,212,0.06),transparent)] pointer-events-none" />

      {/* AI Analyzing Overlay */}
      <AnimatePresence>
        {analyzing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-space/85 backdrop-blur-md z-50 flex flex-col items-center justify-center gap-4"
          >
            <svg className="w-12 h-12 animate-spin text-violet-500 mb-2" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <h2 className="text-xl font-bold font-display text-white">System Processing</h2>
            <p className="text-sm font-mono text-cyan-400 animate-pulse">{analyzingStep}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-4xl mx-auto relative z-10">
        {/* Navigation & Header */}
        <div className="flex items-center justify-between mb-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-cyan-400 transition-colors no-min"
          >
            ← Back to dashboard
          </Link>
          <div className="flex items-center gap-2 glass rounded-full px-3 py-1 border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-[10px] text-slate-400 font-mono">PROFILE INTERFACE</span>
          </div>
        </div>

        {/* Dynamic HUD Profile Header Card */}
        <div className="glass-card rounded-2xl p-6 mb-8 relative overflow-hidden hologram-panel" style={{ borderColor: 'rgba(6,182,212,0.25)' }}>
          <div className="hud-corner hud-corner-tl" style={{ borderColor: 'rgba(6,182,212,0.6)' }} />
          <div className="hud-corner hud-corner-br" style={{ borderColor: 'rgba(6,182,212,0.6)' }} />

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-white mb-2">
                Edit Professional Profile
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm">
                Complete your profile to optimize Career Score ratings and onboard key career tools.
              </p>
            </div>
            
            {/* Live Progress HUD */}
            <div className="w-full md:w-auto flex flex-col items-end gap-1">
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Completion:</span>
                <span className="text-2xl font-bold font-mono text-cyan-400">{completionPercentage}%</span>
              </div>
              <div className="w-full md:w-48 h-2 bg-white/5 border border-white/10 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-cyan-500 to-violet-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${completionPercentage}%` }}
                  transition={{ type: 'spring', stiffness: 80 }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Notifications */}
        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 rounded-xl border border-green-500/30 px-4 py-3 text-sm text-green-400 flex items-start gap-2 bg-green-500/5 backdrop-blur-md"
            >
              <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Profile updated successfully! Completion rating recalculated in real time.</span>
            </motion.div>
          )}

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-6 rounded-xl border border-red-500/30 px-4 py-3 text-sm text-red-400 flex items-start gap-2 bg-red-500/5 backdrop-blur-md"
            >
              <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Profile Editor Form */}
        <form onSubmit={handleSave}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            
            {/* Section 1: Account Settings */}
            <div className="glass-card rounded-2xl p-6 relative overflow-hidden" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-br" />
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" /> Account Settings
              </h2>
              
              <div className="space-y-4">
                <AuthInput
                  label="Display Name"
                  type="text"
                  placeholder="Your Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                    Email Address (Read-only)
                  </label>
                  <div className="w-full px-4 py-3.5 rounded-xl border border-white/5 bg-white/[0.02] text-slate-400 text-sm font-mono cursor-not-allowed">
                    {profile.email}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Academic Background */}
            <div className="glass-card rounded-2xl p-6 relative overflow-hidden" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-br" />
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-violet-400" /> Academic Background
              </h2>

              <div className="space-y-4">
                <AuthInput
                  label="University / Institution"
                  type="text"
                  placeholder="e.g. Stanford University"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                />

                <AuthInput
                  label="Degree / Major"
                  type="text"
                  placeholder="e.g. B.S. Computer Science"
                  value={degree}
                  onChange={(e) => setDegree(e.target.value)}
                />

                <AuthInput
                  label="Graduation Year"
                  type="text"
                  placeholder="e.g. 2026"
                  value={gradYear}
                  onChange={(e) => setGradYear(e.target.value)}
                  inputMode="numeric"
                />
              </div>
            </div>

            {/* Section 3: Professional Presence (Full Width) */}
            <div className="glass-card rounded-2xl p-6 relative overflow-hidden md:col-span-2" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <div className="hud-corner hud-corner-tl" />
              <div className="hud-corner hud-corner-br" />
              <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-5 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" /> Professional Presence
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex flex-col">
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                    Short Bio
                  </label>
                  <textarea
                    rows={8}
                    placeholder="Briefly describe your career trajectory, core strengths, and aspirations..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-white/10 bg-white/[0.03] text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all text-sm resize-none h-[188px]"
                  />
                </div>

                <div className="space-y-4">
                  <AuthInput
                    label="LinkedIn URL"
                    type="url"
                    placeholder="https://linkedin.com/in/username"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                  />

                  <AuthInput
                    label="GitHub URL"
                    type="url"
                    placeholder="https://github.com/username"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                  />

                  <div className="flex flex-col">
                    <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
                      Resume Attachment (PDF)
                    </label>
                    {resumeFileName ? (
                      <div className="space-y-3">
                        <div className="p-4 rounded-xl border border-cyan-500/20 bg-cyan-500/[0.02] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 flex-shrink-0">
                              📄
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">{resumeFileName}</p>
                              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                                Uploaded: {resumeUploadedAt ? new Date(resumeUploadedAt).toLocaleDateString() : 'N/A'}
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2 w-full sm:w-auto">
                            <button
                              type="button"
                              onClick={handleViewResume}
                              className="flex-1 sm:flex-none px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/15 hover:border-cyan-500/30 text-xs font-semibold text-cyan-400 transition-all no-min"
                            >
                              View
                            </button>
                            <label className="flex-1 sm:flex-none px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/15 hover:border-cyan-500/30 text-xs font-semibold text-white cursor-pointer transition-all no-min text-center flex items-center justify-center">
                              Replace
                              <input
                                type="file"
                                accept=".pdf"
                                onChange={handleUploadResume}
                                className="hidden"
                                disabled={uploadingResume}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={handleDeleteResume}
                              className="flex-1 sm:flex-none px-3 py-1.5 rounded-lg bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 hover:border-red-500/40 text-xs font-semibold text-red-400 transition-all no-min"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleAnalyze}
                          disabled={analyzing}
                          className="w-full py-3 rounded-xl bg-violet-600/80 hover:bg-violet-500 text-xs font-bold text-white transition-all duration-300 flex items-center justify-center gap-2 border border-violet-500/30 shadow-lg shadow-violet-500/10 disabled:opacity-50 disabled:cursor-not-allowed no-min"
                        >
                          <span className="text-sm">✨</span>
                          <span>Analyze Resume with GPT-5</span>
                        </button>
                      </div>
                    ) : (
                      <label className={`border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all duration-300 ${uploadingResume ? 'opacity-50 pointer-events-none' : 'border-white/10 hover:border-cyan-500/30 hover:bg-cyan-500/[0.01]'}`}>
                        <input
                          type="file"
                          accept=".pdf"
                          onChange={handleUploadResume}
                          className="hidden"
                          disabled={uploadingResume}
                        />
                        {uploadingResume ? (
                          <>
                            <svg className="w-6 h-6 animate-spin text-cyan-500" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            <span className="text-xs text-cyan-400 font-mono mt-1">Uploading resume...</span>
                          </>
                        ) : (
                          <>
                            <div className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 group-hover:text-cyan-400 text-lg">
                              📤
                            </div>
                            <div className="text-center">
                              <span className="text-xs font-semibold text-white">Click to upload resume</span>
                              <p className="text-[10px] text-slate-500 mt-1 font-mono">PDF documents only (max 10MB)</p>
                            </div>
                          </>
                        )}
                      </label>
                    )}
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-4">
            <Link href="/dashboard" passHref legacyBehavior>
              <motion.a
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                className="px-6 py-3.5 rounded-xl font-semibold text-sm text-slate-400 border border-white/10 hover:text-white hover:border-white/20 transition-all duration-300 cursor-pointer"
              >
                Cancel
              </motion.a>
            </Link>

            <motion.button
              type="submit"
              disabled={saving}
              whileHover={{ scale: saving ? 1 : 1.02, y: saving ? 0 : -1 }}
              whileTap={{ scale: saving ? 1 : 0.98 }}
              className="px-8 py-3.5 rounded-xl font-semibold text-sm text-white transition-all duration-300 relative overflow-hidden disabled:opacity-60 disabled:cursor-not-allowed"
              style={{
                background: 'linear-gradient(135deg, #06b6d4, #8b5cf6)',
                boxShadow: saving ? 'none' : '0 0 20px rgba(6,182,212,0.25)',
              }}
            >
              {!saving && (
                <div className="absolute inset-0 bg-white/10 translate-x-[-100%] hover:translate-x-0 transition-transform duration-300" />
              )}
              <span className="relative flex items-center justify-center gap-2">
                {saving && (
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                )}
                {saving ? 'Saving changes...' : 'Save Changes'}
              </span>
            </motion.button>
          </div>
        </form>

      </div>
    </div>
  );
}
