import React from 'react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  children: React.ReactNode;
}

export default function Select({
  children,
  className = '',
  ...props
}: SelectProps) {
  return (
    <select
      className={`w-full bg-slate-950/40 border border-white/5 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 rounded-xl px-4 py-3 text-xs text-white focus:outline-none transition-all ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}
