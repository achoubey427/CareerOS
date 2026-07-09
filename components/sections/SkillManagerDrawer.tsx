'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Skill } from '@/components/three/SkillPlanets';

interface SkillManagerDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  skills: Skill[];
  onSkillsChange: () => void;
}

const CATEGORIES = [
  { value: 'framework', label: 'Framework / Library' },
  { value: 'language', label: 'Programming Language' },
  { value: 'database', label: 'Database' },
  { value: 'cloud', label: 'Cloud / DevOps' },
  { value: 'tool', label: 'Tool / Utility' },
  { value: 'soft_skill', label: 'Soft Skill' },
  { value: 'leadership', label: 'Leadership / Strategy' }
];

export default function SkillManagerDrawer({ isOpen, onClose, skills, onSkillsChange }: SkillManagerDrawerProps) {
  // Add Skill Form States
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('framework');
  const [newSkillLevel, setNewSkillLevel] = useState(50);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Group skills into active vs recommended
  const activeSkills = skills.filter((s) => !s.is_recommended);
  const recommendedSkills = skills.filter((s) => s.is_recommended);

  // Add a new skill (manual)
  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;

    setAdding(true);
    setError(null);

    try {
      const response = await fetch('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newSkillName.trim(),
          level: newSkillLevel,
          category: newSkillCategory,
          skill_source: 'manual',
          is_recommended: false
        })
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Failed to add skill.');
      }

      setNewSkillName('');
      setNewSkillLevel(50);
      onSkillsChange();
    } catch (err: any) {
      setError(err.message || 'An error occurred.');
    } finally {
      setAdding(false);
    }
  };

  // Claim a recommended skill gap (converts to active manual skill)
  const handleClaimSkill = async (skill: Skill) => {
    setError(null);
    try {
      const response = await fetch('/api/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: skill.name,
          level: 50, // default claim level
          category: skill.category,
          skill_source: 'manual',
          is_recommended: false
        })
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Failed to claim skill.');
      }

      onSkillsChange();
    } catch (err: any) {
      setError(err.message || 'Failed to claim skill.');
    }
  };

  // Update proficiency level (debounced/triggered on range slider change completion)
  const handleUpdateLevel = async (id: string, newLevel: number) => {
    try {
      const response = await fetch('/api/skills', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, level: newLevel })
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || 'Failed to update level.');
      }

      onSkillsChange();
    } catch (err: any) {
      console.error(err.message);
    }
  };

  // Delete a skill
  const handleDeleteSkill = async (id: string) => {
    if (!confirm('Are you sure you want to remove this skill?')) return;

    try {
      const response = await fetch('/api/skills', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || 'Failed to delete skill.');
      }

      onSkillsChange();
    } catch (err: any) {
      setError(err.message || 'Failed to delete skill.');
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop overlay */}
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity" onClick={onClose} />

      {/* Slide-over panel */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 26, stiffness: 220 }}
        className="fixed top-0 right-0 h-full w-full max-w-md bg-space/95 border-l border-white/10 z-50 overflow-hidden flex flex-col shadow-2xl backdrop-blur-md"
      >
        {/* Tech Cyber Corners */}
        <div className="hud-corner hud-corner-tl" />
        <div className="hud-corner hud-corner-bl" />
        <div className="scanline-bar pointer-events-none" />

        {/* Drawer Header */}
        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div>
            <h2 className="text-lg font-bold font-display text-white">Manage Skills Universe</h2>
            <p className="text-xs text-slate-400 mt-1">Configure active telemetry and bridge gap suggestions.</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 hover:border-cyan-500/30 hover:text-cyan-400 flex items-center justify-center text-slate-400 text-xs font-mono transition-all"
          >
            [X]
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 select-none">
          {error && (
            <div className="p-3 text-xs bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl font-mono">
              ⚠️ {error}
            </div>
          )}

          {/* Section 1: Add Skill Form */}
          <div className="glass-card rounded-xl p-4 border-cyan-500/20 bg-cyan-500/[0.01]">
            <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" /> Add Manual Skill
            </h3>
            <form onSubmit={handleAddSkill} className="space-y-4">
              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">Skill Name</label>
                <input
                  type="text"
                  placeholder="e.g. Docker, Python, Kubernetes"
                  value={newSkillName}
                  onChange={(e) => setNewSkillName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-white/10 bg-white/[0.02] text-sm text-white placeholder-slate-600 focus:outline-none focus:border-cyan-500/50 transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">Category</label>
                  <select
                    value={newSkillCategory}
                    onChange={(e) => setNewSkillCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-white/10 bg-space text-sm text-white focus:outline-none focus:border-cyan-500/50 transition-colors"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">Level: {newSkillLevel}%</label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={newSkillLevel}
                    onChange={(e) => setNewSkillLevel(parseInt(e.target.value))}
                    className="w-full h-8 accent-cyan-500 cursor-pointer"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={adding || !newSkillName.trim()}
                className="w-full py-2 bg-cyan-600/80 hover:bg-cyan-500 text-xs font-bold text-white rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {adding ? 'Syncing...' : 'Add Skill to Galaxy'}
              </button>
            </form>
          </div>

          {/* Section 2: Active Skills List */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-violet-400" /> Active Orbiting Skills ({activeSkills.length})
            </h3>
            {activeSkills.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono italic p-3 border border-dashed border-white/5 rounded-xl text-center">
                No active skills mapped. Upload a resume to harvest initial skills.
              </p>
            ) : (
              <div className="space-y-3">
                {activeSkills.map((skill) => (
                  <div key={skill.id} className="p-3.5 rounded-xl border border-white/5 bg-white/[0.01] hover:bg-white/[0.02] transition-colors relative group">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div>
                        <div className="text-sm font-semibold text-white truncate max-w-[200px]">{skill.name}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[9px] px-1.5 py-0.5 bg-violet-500/10 border border-violet-500/20 text-violet-400 rounded-full font-mono font-semibold uppercase tracking-wider">
                            {skill.category}
                          </span>
                          <span className="text-[8px] text-slate-500 font-mono">
                            Src: {skill.skill_source.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteSkill(skill.id)}
                        className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-red-400 transition-opacity p-1 text-xs font-mono"
                        title="Remove Skill"
                      >
                        [Delete]
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        defaultValue={skill.level}
                        onMouseUp={(e) => handleUpdateLevel(skill.id, parseInt((e.target as HTMLInputElement).value))}
                        onTouchEnd={(e) => handleUpdateLevel(skill.id, parseInt((e.target as HTMLInputElement).value))}
                        className="flex-1 h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-violet-500"
                      />
                      <span className="text-[10px] font-mono text-slate-400 min-w-[30px] text-right">{skill.level}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 3: Recommended Gap Suggestions */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" /> Suggested Gaps ({recommendedSkills.length})
            </h3>
            {recommendedSkills.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono italic p-3 border border-dashed border-white/5 rounded-xl text-center">
                No gaps logged. Compare resume to a job description to trigger suggested gaps.
              </p>
            ) : (
              <div className="space-y-3">
                {recommendedSkills.map((skill) => (
                  <div key={skill.id} className="p-3.5 rounded-xl border border-amber-500/10 bg-amber-500/[0.01] hover:bg-amber-500/[0.02] flex items-center justify-between gap-4 transition-colors">
                    <div>
                      <div className="text-sm font-semibold text-amber-300">{skill.name}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[9px] px-1.5 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-full font-mono font-semibold uppercase tracking-wider">
                          {skill.category}
                        </span>
                        <span className="text-[8px] text-slate-500 font-mono">
                          Src: Job Match
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleClaimSkill(skill)}
                        className="px-2.5 py-1 bg-amber-500/15 border border-amber-500/30 hover:bg-amber-500/30 text-amber-300 font-bold text-[10px] rounded-lg transition-all"
                      >
                        Claim Skill
                      </button>
                      <button
                        onClick={() => handleDeleteSkill(skill.id)}
                        className="text-slate-500 hover:text-red-400 text-xs font-mono p-1"
                        title="Dismiss"
                      >
                        [X]
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      </motion.div>
    </>
  );
}
