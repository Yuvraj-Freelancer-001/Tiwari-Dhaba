// Server-render stand-in for motion-experience.tsx. The real component only
// adds browser-side effects (smooth scroll, cursor, scroll reveals) that need
// gsap/lenis and `window`. The build-time prerender aliases this file in
// (see vite.config.ts) so those libraries never load in Node, while the
// rendered DOM keeps the same wrapper element as the client.
export function MotionExperience({ children }: { children: React.ReactNode }) {
  return <div className="motion-experience">{children}</div>;
}
