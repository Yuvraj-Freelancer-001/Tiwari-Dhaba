import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'wouter';
import type LenisClass from 'lenis';

// gsap, ScrollTrigger and lenis are decorative. They are fetched after the page
// has painted and become usable, so they never delay first content.
type MotionLibs = {
  gsap: typeof import('gsap').default;
  ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger;
  Lenis: typeof LenisClass | null;
};

async function loadMotionLibs(withSmoothScroll: boolean): Promise<MotionLibs> {
  const [gsapModule, triggerModule, lenisModule] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    withSmoothScroll ? import('lenis') : Promise.resolve(null),
  ]);
  gsapModule.default.registerPlugin(triggerModule.ScrollTrigger);
  return { gsap: gsapModule.default, ScrollTrigger: triggerModule.ScrollTrigger, Lenis: lenisModule?.default ?? null };
}

function MagneticCursor({ gsap }: { gsap: MotionLibs['gsap'] }) {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState(false);
  const magneticTarget = useRef<HTMLElement | null>(null);
  const dot = useRef<HTMLDivElement>(null);
  const follow = useRef<{ x: (value: number) => void; y: (value: number) => void } | null>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;
    setEnabled(true);
    document.documentElement.classList.add('has-custom-cursor');

    const moveDot = (nextX: number, nextY: number) => {
      if (!follow.current && dot.current) {
        gsap.set(dot.current, { x: nextX, y: nextY });
        follow.current = {
          x: gsap.quickTo(dot.current, 'x', { duration: 0.18, ease: 'power3.out' }),
          y: gsap.quickTo(dot.current, 'y', { duration: 0.18, ease: 'power3.out' }),
        };
      }
      follow.current?.x(nextX);
      follow.current?.y(nextY);
    };

    const onMove = (event: PointerEvent) => {
      const target = event.target instanceof Element
        ? event.target.closest<HTMLElement>('a, button, [data-magnetic]')
        : null;
      const previousTarget = magneticTarget.current;
      if (previousTarget && previousTarget !== target) {
        gsap.to(previousTarget, { x: 0, y: 0, duration: 0.34, ease: 'power3.out', overwrite: 'auto' });
      }
      if (target && !target.hasAttribute('disabled')) {
        const bounds = target.getBoundingClientRect();
        moveDot(
          event.clientX + (bounds.left + bounds.width / 2 - event.clientX) * 0.18,
          event.clientY + (bounds.top + bounds.height / 2 - event.clientY) * 0.18,
        );
        setActive(true);
        if (target.hasAttribute('data-magnetic')) {
          gsap.to(target, {
            x: (event.clientX - (bounds.left + bounds.width / 2)) * 0.11,
            y: (event.clientY - (bounds.top + bounds.height / 2)) * 0.11,
            duration: 0.34,
            ease: 'power3.out',
            overwrite: 'auto',
          });
          magneticTarget.current = target;
        } else {
          magneticTarget.current = null;
        }
      } else {
        moveDot(event.clientX, event.clientY);
        setActive(false);
        magneticTarget.current = null;
      }
      setVisible(true);
    };
    const onLeave = () => {
      setVisible(false);
      setActive(false);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      if (magneticTarget.current) gsap.to(magneticTarget.current, { x: 0, y: 0, duration: 0.24, overwrite: 'auto' });
      document.documentElement.classList.remove('has-custom-cursor');
    };
  }, [gsap]);

  if (!enabled) return null;
  return (
    <div
      ref={dot}
      className={`magnetic-cursor ${visible ? 'is-visible' : ''} ${active ? 'is-active' : ''}`}
      aria-hidden="true"
    />
  );
}

export function MotionExperience({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<InstanceType<typeof LenisClass> | null>(null);
  const [libs, setLibs] = useState<MotionLibs | null>(null);
  const [finePointer, setFinePointer] = useState(false);
  const [path] = useLocation();
  const previousPath = useRef(path);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fine = window.matchMedia('(pointer: fine)').matches;
    setFinePointer(fine);
    let active = true;
    let idleHandle = 0;
    const start = () => {
      void loadMotionLibs(fine)
        .then(loaded => { if (active) setLibs(loaded); })
        .catch(() => { /* animations are optional */ });
    };
    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleHandle = window.requestIdleCallback(start, { timeout: 3000 });
      } else {
        idleHandle = window.setTimeout(start, 1500);
      }
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    return () => {
      active = false;
      window.removeEventListener('load', schedule);
      if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idleHandle);
      window.clearTimeout(idleHandle);
    };
  }, []);

  useEffect(() => {
    if (!libs?.Lenis) return;
    const { gsap, ScrollTrigger } = libs;
    const lenis = new libs.Lenis({ duration: 1.05, smoothWheel: true, wheelMultiplier: 0.9 });
    const tick = (time: number) => lenis.raf(time * 1000);
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [libs]);

  // New page → start at the top (not on the first load).
  useEffect(() => {
    if (previousPath.current === path) return;
    previousPath.current = path;
    if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, [path]);

  useEffect(() => {
    const scope = rootRef.current;
    if (!scope || !libs) return;
    const { gsap, ScrollTrigger } = libs;

    const context = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach(element => {
        const distance = Number(element.dataset.depth || 20);
        gsap.to(element, {
          yPercent: -distance,
          ease: 'none',
          scrollTrigger: {
            trigger: element.parentElement || element,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      });

      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach(element => {
        // Anything already on screen stays put; only content further down animates in.
        if (element.getBoundingClientRect().top < window.innerHeight) return;
        gsap.fromTo(
          element,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.72,
            ease: 'power2.out',
            immediateRender: false,
            scrollTrigger: { trigger: element, start: 'top 88%', once: true },
          },
        );
      });
      ScrollTrigger.refresh();
    }, scope);

    return () => context.revert();
  }, [path, libs]);

  return (
    <div ref={rootRef} className="motion-experience">
      {libs && finePointer && <MagneticCursor gsap={libs.gsap} />}
      {children}
    </div>
  );
}
