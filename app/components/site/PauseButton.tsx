"use client";

import { setPaused, usePaused } from "./motion";

export default function PauseButton() {
  const paused = usePaused();
  return (
    <button type="button" className="pause" aria-pressed={paused} aria-label="Jeda animasi" onClick={() => setPaused(!paused)}>
      <span aria-hidden="true" className={paused ? "ikon-jalan" : "ikon-jeda"} />
      <span className="pause-teks" aria-hidden="true">{paused ? "Jalankan" : "Jeda"}</span>
    </button>
  );
}
