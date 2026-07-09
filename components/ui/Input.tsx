import React, { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ icon, className = '', ...props }, ref) => {
    const inputStyles = `w-full bg-slate-950/40 border border-white/5 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 rounded-xl py-3 text-xs text-white focus:outline-none transition-all placeholder:text-slate-700 ${
      icon ? 'pl-10 pr-4' : 'px-4'
    }`;

    if (icon) {
      return (
        <div className="relative w-full">
          <div className="absolute left-3.5 top-3.5 text-slate-600 pointer-events-none flex items-center justify-center">
            {icon}
          </div>
          <input ref={ref} className={`${inputStyles} ${className}`} {...props} />
        </div>
      );
    }

    return <input ref={ref} className={`${inputStyles} ${className}`} {...props} />;
  }
);

Input.displayName = 'Input';

export default Input;
