import { useState } from 'react';

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function WeeklyChart({ weekly = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const width = 640;
  const height = 228;
  const padL = 44;
  const padR = 46;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const count = Math.max(1, weekly.length);
  const slotW = plotW / count;
  const barW = Math.min(34, slotW * 0.42);

  const tempMin = 15;
  const tempMax = 35;

  const yMoisture = (val) => padT + plotH - (Math.max(0, Math.min(100, val)) / 100) * plotH;
  const yTemp = (val) =>
    padT + plotH - ((Math.max(tempMin, Math.min(tempMax, val)) - tempMin) / (tempMax - tempMin)) * plotH;

  const tempPoints = weekly.map((item, idx) => ({
    x: padL + slotW * idx + slotW / 2,
    y: yTemp(item.temp),
    ...item,
  }));

  const linePath = buildSmoothPath(tempPoints);
  const hovered = hoveredIdx !== null ? tempPoints[hoveredIdx] : null;

  return (
    <div className="relative w-full">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[460px] h-auto block select-none"
          role="img"
          aria-label="Grafik tren kelembapan tanah dan suhu mingguan"
        >
          <defs>
            <linearGradient id="tgBarGradLight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1D7A5B" />
              <stop offset="100%" stopColor="#2F9A74" />
            </linearGradient>
            <linearGradient id="tgBarGradDark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.45" />
            </linearGradient>
            <filter id="tgSoftGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Gridlines */}
          {[0, 25, 50, 75, 100].map((pct) => {
            const y = yMoisture(pct);
            return (
              <g key={pct}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  className="stroke-emerald-950/10 dark:stroke-emerald-300/10"
                  strokeWidth="1"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  className="fill-emerald-950/55 dark:fill-emerald-200/50 font-mono-num"
                >
                  {pct}%
                </text>
              </g>
            );
          })}

          {/* Right Axis Temperature Labels */}
          {[15, 25, 35].map((t) => {
            const y = yTemp(t);
            return (
              <text
                key={t}
                x={width - padR + 8}
                y={y + 4}
                textAnchor="start"
                fontSize="11"
                className="fill-emerald-950/55 dark:fill-emerald-200/50 font-mono-num"
              >
                {t}°C
              </text>
            );
          })}

          {/* Moisture Bars */}
          {weekly.map((item, idx) => {
            const cx = padL + slotW * idx + slotW / 2;
            const topY = yMoisture(item.moisture);
            const barH = Math.max(4, padT + plotH - topY);
            const isHover = hoveredIdx === idx;
            return (
              <g
                key={item.day}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {/* Invisible wider hover target */}
                <rect
                  x={padL + slotW * idx}
                  y={padT}
                  width={slotW}
                  height={plotH + padB}
                  fill="transparent"
                />
                <rect
                  x={cx - barW / 2}
                  y={topY}
                  width={barW}
                  height={barH}
                  rx="7"
                  className="fill-[url(#tgBarGradLight)] dark:fill-[url(#tgBarGradDark)] transition-opacity duration-200"
                  opacity={hoveredIdx === null || isHover ? 1 : 0.45}
                />
                <text
                  x={cx}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight={isHover ? '700' : '500'}
                  className={
                    isHover
                      ? 'fill-[#0F2F26] dark:fill-emerald-200'
                      : 'fill-emerald-950/60 dark:fill-emerald-200/60'
                  }
                >
                  {item.day}
                </text>
              </g>
            );
          })}

          {/* Smooth Temperature Line */}
          <path
            d={linePath}
            fill="none"
            stroke="#D97742"
            strokeWidth="2.6"
            strokeLinecap="round"
            filter="url(#tgSoftGlow)"
            className="pointer-events-none"
          />

          {/* Temperature Nodes */}
          {tempPoints.map((pt, idx) => {
            const isHover = hoveredIdx === idx;
            return (
              <circle
                key={`pt-${pt.day}`}
                cx={pt.x}
                cy={pt.y}
                r={isHover ? 6 : 4.3}
                fill="#D97742"
                stroke="#ffffff"
                strokeWidth="2"
                className="pointer-events-none transition-all duration-150"
              />
            );
          })}
        </svg>
      </div>

      {/* Floating Tooltip */}
      {hovered && (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-xl bg-[#0E2C24]/95 dark:bg-[#06120E]/95 border border-emerald-400/25 text-white text-xs shadow-lg flex items-center gap-3">
          <span className="font-semibold text-emerald-300">{hovered.day}</span>
          <span className="font-mono-num">Tanah: {hovered.moisture}%</span>
          <span className="font-mono-num text-amber-300">Suhu: {hovered.temp}°C</span>
          {hovered.humidity !== undefined && (
            <span className="font-mono-num text-sky-300">Udara: {hovered.humidity}%</span>
          )}
        </div>
      )}
    </div>
  );
}
