const STAR_COLORS = ['bg-white', 'bg-amber-100', 'bg-fuchsia-200', 'bg-violet-200'];

/** Deterministic star field so the layout is stable across re-renders. */
const STARS = Array.from({ length: 64 }, (_, index) => {
  const left = (index * 37.7 + 11.3) % 100;
  const top = (index * 53.9 + 4.1) % 88;
  const size = 1 + ((index * 7) % 5) * 0.36;
  const opacity = 0.25 + ((index * 13) % 6) * 0.1;
  const delay = -((index * 0.83) % 6);
  const duration = 3.8 + ((index * 11) % 9) * 0.42;

  return {
    left,
    top,
    size,
    opacity,
    delay,
    duration,
    color: STAR_COLORS[index % STAR_COLORS.length],
  };
});

/**
 * Fixed, full-page backdrop: aurora orbs, a faint perspective grid, and a
 * twinkling star field. Purely decorative and excluded from the accessibility tree.
 */
export function Background() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ink-950"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(76,29,149,0.42),transparent_58%),radial-gradient(ellipse_at_80%_20%,rgba(192,38,211,0.16),transparent_45%),radial-gradient(ellipse_at_15%_70%,rgba(34,211,238,0.08),transparent_42%)]" />

      <div className="absolute -top-64 left-1/2 h-[620px] w-[900px] -translate-x-1/2 animate-drift rounded-full bg-[radial-gradient(circle,rgba(139,92,246,0.3),rgba(139,92,246,0)_68%)] blur-2xl" />
      <div className="absolute -left-48 top-[36%] h-[460px] w-[460px] animate-float-slow rounded-full bg-violet-600/20 blur-[120px]" />
      <div className="absolute -right-40 top-[8%] h-[480px] w-[480px] animate-float-slow rounded-full bg-fuchsia-500/15 blur-[130px] [animation-delay:-5s]" />
      <div className="absolute -bottom-56 left-[24%] h-[460px] w-[620px] animate-drift rounded-full bg-amber-400/[0.07] blur-[130px] [animation-delay:-9s]" />

      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] [background-size:72px_72px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]" />

      {STARS.map((star, index) => (
        <span
          key={index}
          className={`absolute animate-twinkle rounded-full ${star.color}`}
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            opacity: star.opacity,
            animationDelay: `${star.delay}s`,
            animationDuration: `${star.duration}s`,
          }}
        />
      ))}

      <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-ink-950 via-ink-950/70 to-transparent" />
    </div>
  );
}
