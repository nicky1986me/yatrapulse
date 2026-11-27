'use client';

interface ProbabilityRingProps {
  probability: number;
  size?: number;
}

export function ProbabilityRing({ probability, size = 44 }: ProbabilityRingProps) {
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, probability));
  const offset = circumference - (clamped / 100) * circumference;

  const color =
    clamped >= 75
      ? '#0D9468'
      : clamped >= 45
        ? '#D97706'
        : '#DC2626';

  return (
    <div
      role="img"
      aria-label={`Confirmation probability ${clamped}%`}
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E5DFD2"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="font-mono-code absolute text-[11px] font-bold text-[#0F172A]">
        {clamped}%
      </span>
    </div>
  );
}
