import React, { forwardRef } from 'react';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        className={`w-full rounded-xl border border-white/10 bg-slate-900/30 text-white focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/30 focus:bg-slate-900/80 p-4 text-xs sm:text-sm focus:outline-none transition-all placeholder:text-slate-700 resize-none font-sans leading-relaxed ${className}`}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';

export default Textarea;
