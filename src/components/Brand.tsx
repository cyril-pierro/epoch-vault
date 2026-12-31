interface LogoMarkProps {
  className?: string;
}

/** Gradient app mark: a four-point star inside a glowing rounded tile. */
export function LogoMark({ className = 'h-10 w-10' }: LogoMarkProps) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-amber-300 shadow-[0_10px_30px_-10px_rgba(217,70,239,0.9)] ${className}`}
      aria-hidden="true"
    >
      <span className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.45),transparent_45%)]" />
      <svg viewBox="0 0 24 24" fill="none" className="relative h-[56%] w-[56%] text-white">
        <path
          d="M12 3.4c.8 4.7 3.1 7 7.8 7.8-4.7.8-7 3.1-7.8 7.8-.8-4.7-3.1-7-7.8-7.8C8.9 10.4 11.2 8.1 12 3.4Z"
          fill="currentColor"
        />
        <circle cx="18.6" cy="4.6" r="1.15" fill="#FDF3D7" />
      </svg>
    </span>
  );
}

/** Brand lockup linking back to the top of the page. */
export function Brand() {
  return (
    <a
      href="#top"
      className="group inline-flex items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/80"
      aria-label="New Year Time Capsule home"
    >
      <LogoMark className="h-10 w-10 transition duration-300 group-hover:scale-105" />
      <span className="hidden min-[420px]:flex min-[420px]:flex-col min-[420px]:leading-none">
        <span className="font-display text-[15px] font-semibold tracking-tight text-white">
          Time Capsule
        </span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-fuchsia-200/65">
          New Year 2027
        </span>
      </span>
    </a>
  );
}
