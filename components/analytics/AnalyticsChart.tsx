'use client';

import React, { useState, useId } from 'react';

interface TrendPoint {
  date: string;
  value: number;
}

interface AnalyticsChartProps {
  data: TrendPoint[];
  strokeColor?: string;
  gradientId?: string;
  valueSuffix?: string;
  hasEnoughData?: boolean;
}

export default function AnalyticsChart({
  data,
  strokeColor = '#06b6d4',
  gradientId = 'chart-gradient',
  valueSuffix = '',
  hasEnoughData = true
}: AnalyticsChartProps) {
  const [hoveredPoint, setHoveredPoint] = useState<{ x: number; y: number; date: string; value: number } | null>(null);
  
  // Unique IDs for SVG elements to prevent SSR collisions
  const clipPathId = useId();
  const gradId = useId();
  const fillGradId = useId();

  if (!hasEnoughData || data.length < 2) {
    return (
      <div className="h-64 flex flex-col items-center justify-center border border-white/5 rounded-2xl bg-white/[0.02] backdrop-blur-md relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/[0.02] to-violet-500/[0.02] pointer-events-none" />
        <div className="relative z-10 text-center px-6">
          <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-4 text-slate-500">
            📊
          </div>
          <h4 className="text-sm font-semibold text-slate-400">Not Enough Historical Data</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">
            Analytics snapshot history requires at least 5 days of metrics tracking to render trend curves.
          </p>
        </div>
      </div>
    );
  }

  // Dimensions
  const width = 500;
  const height = 200;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Find min and max
  const values = data.map((d) => d.value);
  const maxVal = Math.max(...values, 1);
  const minVal = Math.min(...values, 0);
  const valRange = maxVal - minVal || 1;

  // Calculate coordinates
  const points = data.map((d, index) => {
    const x = paddingLeft + (index / (data.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight - ((d.value - minVal) / valRange) * chartHeight;
    return { x, y, date: d.date, value: d.value };
  });

  // Construct SVG Path
  let pathD = '';
  points.forEach((p, index) => {
    if (index === 0) {
      pathD += `M ${p.x} ${p.y}`;
    } else {
      // Smooth curve using cubic bezier
      const prev = points[index - 1];
      const cpX1 = prev.x + (p.x - prev.x) / 2;
      const cpY1 = prev.y;
      const cpX2 = prev.x + (p.x - prev.x) / 2;
      const cpY2 = p.y;
      pathD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p.x} ${p.y}`;
    }
  });

  // Construct Area Path (closed polygon for gradient fill)
  const areaD = `${pathD} L ${points[points.length - 1].x} ${height - paddingBottom} L ${points[0].x} ${height - paddingBottom} Z`;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    
    // Scale clientX to SVG viewBox space
    const svgX = (clientX / rect.width) * width;

    // Find closest point
    let closest = points[0];
    let minDist = Math.abs(points[0].x - svgX);

    points.forEach((p) => {
      const dist = Math.abs(p.x - svgX);
      if (dist < minDist) {
        minDist = dist;
        closest = p;
      }
    });

    if (minDist < 30) {
      setHoveredPoint(closest);
    } else {
      setHoveredPoint(null);
    }
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
  };

  return (
    <div className="relative w-full h-full min-h-[220px]">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full select-none overflow-visible pointer-events-auto"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={strokeColor} />
            <stop offset="100%" stopColor="#a78bfa" />
          </linearGradient>
          <linearGradient id={fillGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.25" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
          </linearGradient>
          <clipPath id={clipPathId}>
            <rect x={paddingLeft} y={0} width={chartWidth} height={height} />
          </clipPath>
        </defs>

        {/* Y Grid Lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
          const y = paddingTop + ratio * chartHeight;
          const gridVal = Math.round(maxVal - ratio * valRange);
          return (
            <g key={idx} className="opacity-40">
              <line
                x1={paddingLeft}
                y1={y}
                x2={width - paddingRight}
                y2={y}
                stroke="white"
                strokeOpacity="0.04"
                strokeWidth="1"
              />
              <text
                x={paddingLeft - 8}
                y={y + 4}
                fill="rgba(255,255,255,0.4)"
                fontSize="8"
                fontFamily="monospace"
                textAnchor="end"
              >
                {gridVal}
              </text>
            </g>
          );
        })}

        {/* Area Fill */}
        <path d={areaD} fill={`url(#${fillGradId})`} clipPath={`url(#${clipPathId})`} />

        {/* Line Stroke */}
        <path
          d={pathD}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="2.5"
          strokeLinecap="round"
          clipPath={`url(#${clipPathId})`}
        />

        {/* X Labels (reduced frequency to prevent overlap) */}
        {points.map((p, idx) => {
          // Render label only for first, middle, last, or every 7th day
          const showLabel = idx === 0 || idx === points.length - 1 || (points.length > 10 && idx === Math.floor(points.length / 2));
          if (!showLabel) return null;

          return (
            <text
              key={idx}
              x={p.x}
              y={height - 12}
              fill="rgba(255,255,255,0.3)"
              fontSize="8"
              fontFamily="monospace"
              textAnchor="middle"
            >
              {p.date}
            </text>
          );
        })}

        {/* Hover elements */}
        {hoveredPoint && (
          <g>
            <line
              x1={hoveredPoint.x}
              y1={paddingTop}
              x2={hoveredPoint.x}
              y2={height - paddingBottom}
              stroke={strokeColor}
              strokeOpacity="0.3"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <circle
              cx={hoveredPoint.x}
              cy={hoveredPoint.y}
              r="5"
              fill={strokeColor}
              stroke="white"
              strokeWidth="1.5"
              style={{ filter: `drop-shadow(0 0 8px ${strokeColor})` }}
            />
          </g>
        )}
      </svg>

      {/* Interactive Tooltip popup */}
      {hoveredPoint && (
        <div
          className="absolute z-20 pointer-events-none bg-space-light/95 border border-white/10 rounded-lg px-2.5 py-1.5 shadow-2xl backdrop-blur-md flex flex-col gap-0.5 text-left"
          style={{
            left: `${(hoveredPoint.x / width) * 100}%`,
            top: `${(hoveredPoint.y / height) * 100 - 30}%`,
            transform: 'translate(-50%, -100%)',
            minWidth: '90px'
          }}
        >
          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">{hoveredPoint.date}</span>
          <span className="text-xs font-bold text-white font-mono">
            {hoveredPoint.value}
            <span className="text-[10px] text-slate-300 ml-0.5">{valueSuffix}</span>
          </span>
        </div>
      )}
    </div>
  );
}
