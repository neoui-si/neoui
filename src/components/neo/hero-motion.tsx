"use client";

import * as React from "react";
import { IconPlayerPauseFilled, IconPlayerPlayFilled } from "@tabler/icons-react";

import { cn } from "@/lib/utils";

/**
 * neo/ui: motion shared by the hero blocks. `useHeroPointer` gives a stage two CSS variables, --hx and
 * --hy, from -1 to 1, that follow the pointer on a spring. `HeroMotionStyles` holds the keyframes:
 * `neo-rise` for an entrance, with the delay set through --hd, and `neo-float`, `neo-drift` and
 * `neo-pan` for motion that loops. Looping motion needs `HeroPause` beside it. Everything holds still
 * under reduced motion.
 */
export function useReducedHeroMotion() {
  return React.useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** Attach the returned ref to the stage. Nothing follows a finger, so touch screens stay at rest. */
export function useHeroPointer<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const reduced = useReducedHeroMotion();
  React.useEffect(() => {
    const stage = ref.current;
    if (!stage || reduced || window.matchMedia("(pointer: coarse)").matches) return;
    let frame = 0;
    const want = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    const step = () => {
      now.x += (want.x - now.x) * 0.09;
      now.y += (want.y - now.y) * 0.09;
      stage.style.setProperty("--hx", now.x.toFixed(4));
      stage.style.setProperty("--hy", now.y.toFixed(4));
      frame = Math.abs(want.x - now.x) + Math.abs(want.y - now.y) > 0.001 ? requestAnimationFrame(step) : 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(step);
    };
    const move = (event: PointerEvent) => {
      const box = stage.getBoundingClientRect();
      want.x = ((event.clientX - box.left) / box.width) * 2 - 1;
      want.y = ((event.clientY - box.top) / box.height) * 2 - 1;
      wake();
    };
    const leave = () => {
      want.x = 0;
      want.y = 0;
      wake();
    };
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerleave", leave);
    };
  }, [reduced]);
  return ref;
}

/** False while the stage is off screen, so timers can stop. */
export function useOnScreen<T extends HTMLElement>(ref: React.RefObject<T | null>) {
  const [seen, setSeen] = React.useState(false);
  React.useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const watch = new IntersectionObserver(([entry]) => setSeen(Boolean(entry?.isIntersecting)));
    watch.observe(element);
    return () => watch.disconnect();
  }, [ref]);
  return seen;
}

export function HeroMotionStyles() {
  return (
    <style href="neo-hero-motion" precedence="default">{`
@keyframes neo-rise{from{opacity:0;translate:0 18px}to{opacity:1;translate:0 0}}
@keyframes neo-float{50%{translate:0 -10px}}
@keyframes neo-drift{50%{transform:scale(1.05)}}
@keyframes neo-pan{50%{object-position:60% 50%}}
.neo-rise{animation:neo-rise .7s cubic-bezier(.2,.7,.2,1) both;animation-delay:var(--hd,0s)}
[data-hero-paused] *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){.neo-rise{animation:none}}
`}</style>
  );
}

/** Stops the stage's looping motion. Set `paused` as `data-hero-paused` on the stage. */
export function HeroPause({ paused, onToggle, label, tone = "light", className }: { paused: boolean; onToggle: () => void; label: string; tone?: "light" | "dark"; className?: string }) {
  const reduced = useReducedHeroMotion();
  if (reduced) return null;
  return (
    <button
      type="button"
      data-slot="hero-pause"
      aria-pressed={paused}
      aria-label={`${paused ? "Play" : "Pause"} ${label}`}
      onClick={onToggle}
      className={cn(
        "absolute right-3 bottom-3 z-10 grid size-9 cursor-pointer place-items-center rounded-lg outline-none backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid",
        tone === "light" ? "bg-black/45 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.3)] outline-white" : "bg-white/70 text-[#111] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.14)] outline-[#111]",
        className,
      )}
    >
      {paused ? <IconPlayerPlayFilled aria-hidden="true" size={13} /> : <IconPlayerPauseFilled aria-hidden="true" size={13} />}
    </button>
  );
}
