import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hudCorners?: boolean;
}

export default function Card({
  children,
  hudCorners = false,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      className={`glass-card rounded-2xl p-6 border-white/[0.04] relative overflow-hidden contain-layout contain-style will-change-transform ${className}`}
      {...props}
    >
      {hudCorners && (
        <>
          <div className="hud-corner hud-corner-tl" />
          <div className="hud-corner hud-corner-br" />
        </>
      )}
      {children}
    </div>
  );
}
