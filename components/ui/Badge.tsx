import React from 'react';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'junior' | 'mid' | 'senior' | 'lead' | 'cyan' | 'violet' | 'amber' | 'pink' | 'emerald' | 'red' | 'slate';
}

export default function Badge({
  children,
  variant = 'slate',
  className = '',
  ...props
}: BadgeProps) {
  const baseStyles = 'text-[9px] font-mono font-bold uppercase px-2.5 py-0.5 rounded border tracking-wider select-none';
  
  const variantStyles = {
    junior: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    mid: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    senior: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
    lead: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
    cyan: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
    violet: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    pink: 'bg-pink-500/10 text-pink-400 border-pink-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    red: 'bg-red-500/10 text-red-400 border-red-500/20',
    slate: 'bg-slate-800 text-slate-400 border-slate-700',
  };

  return (
    <span
      className={`${baseStyles} ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
