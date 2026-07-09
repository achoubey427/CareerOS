import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'gradient' | 'danger' | 'ghost';
  noMin?: boolean;
}

export default function Button({
  children,
  variant = 'primary',
  noMin = false,
  className = '',
  ...props
}: ButtonProps) {
  const baseStyles = 'inline-flex items-center justify-center font-sans transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed';
  
  const variantStyles = {
    primary: 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-6 py-2.5 rounded-xl shadow-lg shadow-cyan-950/20',
    secondary: 'bg-slate-900 border border-white/10 hover:bg-slate-800 text-white font-semibold px-6 py-2.5 rounded-xl',
    gradient: 'bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 text-slate-950 hover:text-black font-bold tracking-widest uppercase py-3.5 px-6 rounded-xl shadow-lg shadow-cyan-950/20',
    danger: 'bg-red-600/20 border border-red-500/30 hover:bg-red-600/30 text-red-300 px-4.5 py-2 rounded-xl font-bold uppercase tracking-wider',
    ghost: 'text-slate-400 hover:text-white hover:bg-white/5 px-4 py-2 rounded-xl font-semibold',
  };

  const minTargetStyles = noMin ? 'no-min' : '';

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${minTargetStyles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
