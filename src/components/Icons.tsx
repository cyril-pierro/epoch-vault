import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const strokeProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const;

export function SparklesIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="M12 3.2 13.9 8.1 18.8 10l-4.9 1.9L12 16.8l-1.9-4.9L5.2 10l4.9-1.9L12 3.2Z" />
      <path d="m18.5 15.5.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z" />
      <path d="m5 2.8.5 1.2L6.7 4.5l-1.2.5L5 6.2 4.5 5 3.3 4.5 4.5 4 5 2.8Z" />
    </svg>
  );
}

export function WalletIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H18a2 2 0 0 1 2 2v1" />
      <path d="M3 7.5V17a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3" />
      <path d="M20 10h-4a2 2 0 0 0 0 4h4a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1Z" />
      <circle cx="16.5" cy="12" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LockIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <rect x="5" y="10.5" width="14" height="10.5" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <path d="M12 15v2" />
    </svg>
  );
}

export function LockOpenIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <rect x="5" y="10.5" width="14" height="10.5" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 7.7-1.5" />
      <path d="M12 15v2" />
    </svg>
  );
}

export function KeyIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 8.5-8.5" />
      <path d="m16 7 2.5 2.5" />
      <path d="m14 9 2 2" />
    </svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.2 2" />
    </svg>
  );
}

export function CalendarIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M8 3v4M16 3v4M3 10h18" />
    </svg>
  );
}

export function ShieldCheckIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="m12 3 7 3v5c0 4.5-2.9 8.2-7 10-4.1-1.8-7-5.5-7-10V6l7-3Z" />
      <path d="m9 12 2 2 4-4.5" />
    </svg>
  );
}

export function EthereumIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M12 2.5 5.8 12.2 12 15.8l6.2-3.6L12 2.5Z" fill="currentColor" fillOpacity="0.95" />
      <path
        d="m5.8 13.4 6.2 8.1 6.2-8.1L12 17l-6.2-3.6Z"
        fill="currentColor"
        fillOpacity="0.55"
      />
    </svg>
  );
}

export function ArrowRightIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function ArrowUpRightIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

export function CheckIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="m5 12.5 4.2 4.2L19 6.5" />
    </svg>
  );
}

export function CheckCircleIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.3 12.3 2.4 2.4 5-5.4" />
    </svg>
  );
}

export function XIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function SpinnerIcon({ className = '', ...props }: IconProps) {
  return (
    <svg {...strokeProps} {...props} className={`animate-spin ${className}`}>
      <path d="M12 3a9 9 0 1 0 9 9" />
    </svg>
  );
}

export function RefreshIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="M20 11a8 8 0 0 0-14.6-3.2M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.6 3.2M20 20v-4h-4" />
    </svg>
  );
}

export function PlusIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <circle cx="12" cy="8" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function AlertTriangleIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="M10.3 4.2 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4" />
      <circle cx="12" cy="16.3" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function BoltIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z" />
    </svg>
  );
}

export function CapsuleIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <rect x="7" y="3" width="10" height="18" rx="5" />
      <path d="M7 12h10" />
      <path d="M10.2 7.5h3.6" />
    </svg>
  );
}

export function QuoteIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M9.5 6.5C6.4 7.8 4.8 10.2 4.8 13.8V18h5.4v-6.4H7.7c.2-1.2 1-2 2.5-2.6l-.7-2.5Zm9 0c-3.1 1.3-4.7 3.7-4.7 7.3V18h5.4v-6.4h-2.5c.2-1.2 1-2 2.5-2.6l-.7-2.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Decorative firework built from deterministic SVG rays. */
export function FireworkBurst({ className = '' }: { className?: string }) {
  const rays = Array.from({ length: 16 }, (_, index) => {
    const angle = (index * Math.PI * 2) / 16;
    const isMajor = index % 2 === 0;
    const inner = isMajor ? 40 : 52;
    const outer = isMajor ? 88 : 76;

    return {
      x1: 100 + Math.cos(angle) * inner,
      y1: 100 + Math.sin(angle) * inner,
      x2: 100 + Math.cos(angle) * outer,
      y2: 100 + Math.sin(angle) * outer,
    };
  });

  const sparks = Array.from({ length: 8 }, (_, index) => {
    const angle = (index * Math.PI * 2) / 8 + Math.PI / 8;
    return {
      cx: 100 + Math.cos(angle) * 68,
      cy: 100 + Math.sin(angle) * 68,
      r: index % 2 === 0 ? 2.2 : 1.5,
    };
  });

  return (
    <svg viewBox="0 0 200 200" fill="none" className={className} aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        {rays.map((ray, index) => (
          <line key={index} {...ray} />
        ))}
      </g>
      <circle cx="100" cy="100" r="6" fill="currentColor" />
      {sparks.map((spark, index) => (
        <circle key={index} {...spark} fill="currentColor" />
      ))}
    </svg>
  );
}

export function LogoutIcon(props: IconProps) {
  return (
    <svg {...strokeProps} {...props}>
      <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
      <path d="m15 8 4 4-4 4" />
      <path d="M19 12H9" />
    </svg>
  );
}
