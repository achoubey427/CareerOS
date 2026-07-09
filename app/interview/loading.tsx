import { ArrowLeft } from 'lucide-react';

export default function InterviewDashboardLoading() {
  return (
    <div className="min-h-screen bg-space text-white relative">
      {/* Background aesthetics */}
      <div className="fixed inset-0 cyber-grid-animated opacity-10 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(99,102,241,0.06),transparent)] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 py-10 relative z-10">
        {/* Back Link Skeleton */}
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 cursor-not-allowed mb-8">
          <ArrowLeft className="w-4 h-4 opacity-40" />
          <div className="h-3.5 w-32 bg-slate-800 rounded animate-pulse" />
        </div>

        {/* Hero Section Skeleton */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-12 border-b border-white/[0.04] pb-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="h-4.5 w-36 bg-slate-800 rounded-full animate-pulse" />
              <div className="h-3 w-28 bg-slate-900 rounded animate-pulse" />
            </div>
            <div className="h-8 w-64 bg-slate-800 rounded animate-pulse" />
            <div className="h-4 w-96 bg-slate-900 rounded animate-pulse" />
          </div>

          <div className="flex items-center gap-4 bg-slate-900/50 border border-white/5 p-4 rounded-2xl">
            <div className="text-center px-4 border-r border-white/10 space-y-2">
              <div className="h-3 w-16 bg-slate-800 rounded animate-pulse" />
              <div className="h-6 w-8 bg-slate-700 rounded animate-pulse mx-auto" />
            </div>
            <div className="text-center px-4 space-y-2">
              <div className="h-3 w-16 bg-slate-800 rounded animate-pulse" />
              <div className="h-6 w-8 bg-slate-700 rounded animate-pulse mx-auto" />
            </div>
          </div>
        </div>

        {/* Dashboard Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Setup card skeleton */}
          <div className="lg:col-span-6 space-y-6">
            <div className="glass-card rounded-2xl p-6 border-white/[0.04] space-y-6">
              <div className="h-4 w-44 bg-slate-850 rounded animate-pulse" />
              
              {/* Type Selectors */}
              <div className="space-y-2">
                <div className="h-3 w-24 bg-slate-900 rounded animate-pulse" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-20 w-full border border-slate-900 bg-slate-950/20 rounded-xl animate-pulse" />
                  ))}
                </div>
              </div>

              {/* Role inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="h-3.5 w-20 bg-slate-900 rounded animate-pulse" />
                  <div className="h-10 w-full bg-slate-950/40 border border-slate-900 rounded-xl" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-24 bg-slate-900 rounded animate-pulse" />
                  <div className="h-10 w-full bg-slate-950/40 border border-slate-900 rounded-xl" />
                </div>
              </div>

              {/* Submit button skeleton */}
              <div className="h-12 w-full bg-slate-850 rounded-xl animate-pulse" />
            </div>
          </div>

          {/* Right Column: History log skeleton */}
          <div className="lg:col-span-6">
            <div className="glass-card rounded-2xl p-6 border-white/[0.04] space-y-6">
              <div className="h-4 w-44 bg-slate-850 rounded animate-pulse" />

              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 w-full border border-slate-900 bg-slate-950/10 rounded-xl animate-pulse" />
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
