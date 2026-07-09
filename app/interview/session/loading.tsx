import { Clock, ArrowLeft } from 'lucide-react';

export default function InterviewSessionLoading() {
  return (
    <div className="min-h-screen bg-space text-white relative overflow-hidden">
      {/* Background aesthetics */}
      <div className="fixed inset-0 cyber-grid-animated opacity-10 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(6,182,212,0.03),transparent)] pointer-events-none" />
      
      {/* HUD Header Skeleton */}
      <header className="relative z-20 border-b border-white/[0.06] bg-slate-950/90 backdrop-blur-md sticky top-0">
        <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="text-slate-500 hover:text-white transition-colors cursor-not-allowed">
              <ArrowLeft className="w-4 h-4 opacity-30" />
            </div>
            <div>
              <div className="h-3.5 w-24 bg-slate-800 rounded animate-pulse" />
              <div className="h-4 w-44 bg-slate-800 rounded animate-pulse mt-2" />
            </div>
          </div>

          {/* Central progress meter skeleton */}
          <div className="flex-1 max-w-md mx-6 hidden md:block space-y-2">
            <div className="flex items-center justify-between">
              <div className="h-3 w-36 bg-slate-900 rounded animate-pulse" />
              <div className="h-3 w-16 bg-slate-900 rounded animate-pulse" />
            </div>
            <div className="h-1.5 w-full bg-slate-950 rounded-full overflow-hidden">
              <div className="h-full w-1/3 bg-slate-800 rounded-full animate-pulse" />
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Timer skeleton */}
            <div className="flex items-center gap-2 border border-slate-800 rounded-xl px-4 py-2 bg-slate-950/40">
              <Clock className="w-4 h-4 text-slate-700 animate-pulse" />
              <div className="h-4 w-12 bg-slate-800 rounded animate-pulse" />
            </div>

            {/* Finish button skeleton */}
            <div className="h-9.5 w-28 bg-slate-900 border border-slate-800 rounded-xl animate-pulse" />
          </div>
        </div>
      </header>

      {/* Workspace Grid Skeleton */}
      <div className="max-w-7xl mx-auto px-6 py-8 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Timeline Sidebar */}
        <div className="lg:col-span-3">
          <div className="glass-card rounded-2xl p-5 border-white/[0.04] space-y-6">
            <div className="h-4 w-28 bg-slate-800 rounded animate-pulse" />
            
            <div className="relative pl-3 space-y-5">
              <div className="absolute top-3 left-4.5 bottom-3.5 w-0.5 bg-slate-900" />
              
              {[1, 2, 3, 4, 5].map((idx) => (
                <div 
                  key={idx}
                  className="w-full rounded-xl p-3 border border-slate-900 bg-slate-950/20 flex items-center justify-between gap-3 relative z-10"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-3.5 h-3.5 rounded-full bg-slate-900 animate-pulse" />
                    <div className="space-y-1">
                      <div className="h-2 w-6 bg-slate-900 rounded animate-pulse" />
                      <div className="h-3 w-16 bg-slate-800 rounded animate-pulse" />
                    </div>
                  </div>
                  <div className="h-3 w-10 bg-slate-900 rounded animate-pulse" />
                </div>
              ))}
            </div>
            
            <div className="pt-4 border-t border-slate-900 flex items-center justify-between">
              <div className="h-3 w-16 bg-slate-900 rounded animate-pulse" />
              <div className="h-3 w-12 bg-slate-900 rounded animate-pulse" />
            </div>
          </div>
        </div>

        {/* Right Side: Active Workspace */}
        <div className="lg:col-span-9 space-y-6">
          
          {/* Question description card skeleton */}
          <div className="glass-card rounded-2xl p-6 border-white/[0.04] relative space-y-4">
            <div className="hud-corner hud-corner-tl" />
            <div className="flex items-center justify-between">
              <div className="h-3 w-32 bg-slate-800 rounded animate-pulse" />
              <div className="flex gap-2">
                <div className="h-4.5 w-16 bg-slate-800 rounded animate-pulse" />
                <div className="h-4.5 w-20 bg-slate-800 rounded animate-pulse" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-4.5 w-full bg-slate-800 rounded animate-pulse" />
              <div className="h-4.5 w-5/6 bg-slate-800 rounded animate-pulse" />
            </div>
          </div>

          {/* Workspace block skeleton */}
          <div className="glass-card rounded-2xl p-6 border-white/[0.04] space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.03] pb-3.5">
              <div className="h-4 w-28 bg-slate-850 rounded animate-pulse" />
              <div className="h-4 w-12 bg-slate-900 rounded animate-pulse" />
            </div>

            {/* Answer editor skeleton */}
            <div className="h-64 w-full bg-slate-950/60 border border-slate-900 rounded-xl animate-pulse p-4 space-y-3">
              <div className="h-3 w-1/3 bg-slate-900 rounded" />
              <div className="h-3 w-1/4 bg-slate-900 rounded" />
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="h-3.5 w-32 bg-slate-900 rounded animate-pulse" />
              <div className="h-10 w-32 bg-slate-850 rounded-xl animate-pulse" />
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
