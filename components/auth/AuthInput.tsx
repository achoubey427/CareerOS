'use client';

import { forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';

interface AuthInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  icon?: ReactNode;
  rightElement?: ReactNode;
}

/**
 * AuthInput — styled form input matching CareerOS glassmorphism design.
 * Supports label, leading icon, trailing element, and error state.
 */
export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(
  ({ label, error, icon, rightElement, className = '', id, ...props }, ref) => {
    const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="w-full">
        {/* Label */}
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-slate-400 uppercase tracking-wider mb-2"
        >
          {label}
        </label>

        {/* Input wrapper */}
        <div className="relative group">
          {/* Leading icon */}
          {icon && (
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-cyan-400 transition-colors duration-200 pointer-events-none">
              {icon}
            </div>
          )}

          {/* Input element */}
          <input
            ref={ref}
            id={inputId}
            className={`
              w-full rounded-xl px-4 py-3 text-sm text-white
              ${icon ? 'pl-10' : ''}
              ${rightElement ? 'pr-12' : ''}
              transition-all duration-200 outline-none
              placeholder:text-slate-600
              ${error
                ? 'border-red-500/60 focus:border-red-400 focus:shadow-[0_0_0_2px_rgba(239,68,68,0.2)]'
                : 'border-white/10 focus:border-cyan-500/50 focus:shadow-[0_0_0_2px_rgba(6,182,212,0.15)]'
              }
              ${className}
            `}
            style={{
              background: 'rgba(255,255,255,0.04)',
              border: error ? '1px solid rgba(239,68,68,0.5)' : '1px solid rgba(255,255,255,0.1)',
              backdropFilter: 'blur(8px)',
            }}
            onFocus={(e) => {
              (e.currentTarget as HTMLElement).style.border = error
                ? '1px solid rgba(239,68,68,0.7)'
                : '1px solid rgba(6,182,212,0.5)';
              props.onFocus?.(e);
            }}
            onBlur={(e) => {
              (e.currentTarget as HTMLElement).style.border = error
                ? '1px solid rgba(239,68,68,0.5)'
                : '1px solid rgba(255,255,255,0.1)';
              props.onBlur?.(e);
            }}
            {...props}
          />

          {/* Trailing element (e.g. show/hide password) */}
          {rightElement && (
            <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
              {rightElement}
            </div>
          )}
        </div>

        {/* Error message */}
        {error && (
          <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1.5" role="alert">
            <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </p>
        )}
      </div>
    );
  }
);

AuthInput.displayName = 'AuthInput';
