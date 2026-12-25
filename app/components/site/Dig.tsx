"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { usePaused } from "./motion";

const COLS = 9;
const ROWS = 5;
const noise = (i: number, k: number) => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** Isinya tertutup tanah, lalu bloknya pecah saat terlihat. Tanpa JavaScript isinya langsung tampak. */
export default function Dig({ children, className = "" }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"open" | "covered" | "breaking">("open");
  const paused = usePaused();

  useEffect(() => {
    const el = box.current;
    if (!el || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < innerHeight) return;
    setPhase("covered");
    let timer: ReturnType<typeof setTimeout>;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watch.disconnect();
        setPhase("breaking");
        timer = setTimeout(() => setPhase("open"), 1700);
      },
      { threshold: 0.3 },
    );
    watch.observe(el);
    return () => {
      watch.disconnect();
      clearTimeout(timer);
      setPhase("open");
    };
  }, [paused]);

  return (
    <div ref={box} className={`dig ${className}`}>
      {children}
      {phase !== "open" && (
        <div className={`dig-tanah ${phase === "breaking" ? "is-pecah" : ""}`} aria-hidden="true">
          {Array.from({ length: COLS * ROWS }, (_, i) => (
            <span
              key={i}
              style={
                {
                  "--dx": `${Math.round((noise(i, 1) - 0.5) * 220)}px`,
                  "--dy": `${Math.round(160 + noise(i, 2) * 260)}px`,
                  "--putar": `${Math.round((noise(i, 3) - 0.5) * 320)}deg`,
                  "--tunda": `${Math.round((i % COLS) * 45 + noise(i, 4) * 260)}ms`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
