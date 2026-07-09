import { RefreshCw } from 'lucide-react';

export default function GlobalLoading() {
  return (
    <div className="min-h-screen bg-space flex flex-col items-center justify-center relative overflow-hidden">
      {/* Background aesthetics */}
      <div className="fixed inset-0 cyber-grid-animated opacity-10 pointer-events-none" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,rgba(6,182,212,0.03),transparent)] pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center justify-center text-center space-y-5">
        {/* Pulsing Loading Core */}
        <div className="relative w-16 h-16 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-cyan-500/20 animate-ping opacity-35" />
          <div className="absolute -inset-1 rounded-full border-2 border-cyan-500/10 animate-pulse" />
          <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
            <RefreshCw className="w-5 h-5 text-cyan-400 animate-spin" />
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-xs font-mono font-bold text-cyan-400 tracking-widest uppercase">Initializing Telemetry</h2>
          <p className="text-[10px] text-slate-500 font-mono tracking-wider">Syncing CareerOS system modules...</p>
        </div>
      </div>
    </div>
  );
}
