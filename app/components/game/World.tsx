"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { AWARD, CONTACT, PROJECTS } from "../../data";
import CopyEmail from "../site/CopyEmail";
import { setPaused, usePaused } from "../site/motion";
import Shot from "../site/Shot";
import { Game, PLACES, type Hud, type Item, type PlaceId, type Weather } from "./engine";

const ITEMS: { id: Item; label: string; img?: string }[] = [
  { id: "tangan", label: "Tangan" },
  { id: "tanah", label: "Tanah", img: "dirt" },
  { id: "kayu", label: "Kayu", img: "wood" },
  { id: "batu", label: "Batu", img: "stone" },
];
const WEATHERS: Weather[] = ["siang", "hujan", "malam"];
const KEYS: Record<string, "left" | "right" | "jump" | "punch"> = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowUp: "jump", KeyW: "jump", Space: "jump", KeyF: "punch",
};
const START: Hud = { gems: 0, visited: [], near: null, item: "tangan", stock: { tanah: 12, kayu: 12, batu: 6 } };
const label = (id: PlaceId) => PLACES.find((p) => p.id === id)!.label;

export default function World() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const game = useRef<Game | null>(null);
  const inView = useRef(true);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [hud, setHud] = useState<Hud>(START);
  const [weather, setWeather] = useState<Weather>("siang");
  const [view, setView] = useState<PlaceId | "peta" | null>(null);
  const paused = usePaused();
  const pausedRef = useRef(paused);

  const open = useCallback((v: PlaceId | "peta") => {
    game.current?.releaseAll();
    if (game.current) game.current.frozen = true;
    setView(v);
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  useEffect(() => {
    const el = canvas.current!;
    let alive = true;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      if (game.current) game.current.ambient = !reduce.matches;
    };
    const run = () => {
      const g = game.current;
      if (!g) return;
      if (inView.current && !pausedRef.current && !document.hidden) g.start();
      else {
        g.stop();
        g.releaseAll();
      }
    };
    const img = new Image();
    img.src = "/assets/game/atlas.png";
    const fonts = Promise.race([document.fonts.load(`16px ${getComputedStyle(el).fontFamily}`), new Promise((r) => setTimeout(r, 1500))]);
    Promise.all([img.decode(), fonts.catch(() => undefined)]).then(
      () => {
        if (!alive) return;
        game.current = new Game(el, img, { hud: setHud, open });
        if (process.env.NODE_ENV !== "production") (window as unknown as { __game: Game }).__game = game.current;
        sync();
        setStatus("ready");
        run();
        game.current.say("Halo, saya Dhani! Ayo jalan-jalan.");
      },
      () => alive && setStatus("error"),
    );

    const size = new ResizeObserver(() => game.current?.resize());
    size.observe(el);
    const watch = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.intersectionRatio > 0.35;
        run();
      },
      { threshold: [0, 0.35, 0.6] },
    );
    watch.observe(el);
    const onKey = (e: KeyboardEvent) => {
      const g = game.current;
      const down = e.type === "keydown";
      if (!g || e.metaKey || e.ctrlKey || e.altKey) return;
      const action = KEYS[e.code];
      if (!down) {
        if (action) g.key(action, false);
        return;
      }
      if (!inView.current || g.frozen || pausedRef.current) return;
      const focus = document.activeElement;
      const onControl = focus instanceof HTMLElement && focus !== el && focus !== document.body && focus.matches("a, button, input, textarea, summary");
      if (onControl && (e.code === "Space" || e.code === "Enter")) return;
      if (action) {
        e.preventDefault();
        g.key(action, true);
      } else if ((e.code === "KeyE" || e.code === "Enter") && !e.repeat) {
        const near = nearRef.current;
        if (near) {
          e.preventDefault();
          g.enter(near);
        }
      } else if (/^Digit[1-4]$/.test(e.code)) g.select(ITEMS[Number(e.code[5]) - 1].id);
    };
    const blur = () => game.current?.releaseAll();
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", run);
    reduce.addEventListener("change", sync);
    runRef.current = run;
    return () => {
      alive = false;
      game.current?.stop();
      game.current = null;
      size.disconnect();
      watch.disconnect();
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", run);
      reduce.removeEventListener("change", sync);
    };
  }, [open]);

  const nearRef = useRef<PlaceId | null>(null);
  const runRef = useRef<() => void>(() => {});
  nearRef.current = hud.near;
  useEffect(() => {
    pausedRef.current = paused;
    runRef.current();
  }, [paused]);

  // Sentuhan: ketuk untuk beraksi, geser tetap menggulir halaman
  const tap = useRef<{ x: number; y: number } | null>(null);
  const spot = (e: ReactPointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  const hold = (name: "left" | "right" | "jump" | "punch") => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      game.current?.key(name, true);
    },
    onPointerUp: () => game.current?.key(name, false),
    onPointerCancel: () => game.current?.key(name, false),
    onKeyDown: (e: React.KeyboardEvent) => (e.key === "Enter" || e.key === " ") && game.current?.key(name, true),
    onKeyUp: () => game.current?.key(name, false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const close = () => dialog.current?.close();
  const project = PROJECTS.find((p) => p.id === view);
  const live = status === "ready";

  return (
    <section className="dunia" aria-label="Dunia Dhani">
      <canvas
        ref={canvas}
        className="dunia-canvas"
        tabIndex={0}
        role="application"
        aria-label="Game kecil berisi proyek saya. Panah kiri dan kanan untuk jalan, spasi untuk lompat, F untuk memukul, E untuk masuk bangunan. Semua isinya juga ada di bagian bawah halaman."
        onPointerMove={(e) => e.pointerType === "mouse" && game.current?.pointerMove(...spot(e))}
        onPointerLeave={() => game.current?.pointerLeave()}
        onPointerDown={(e) => {
          if (e.button !== 0 || paused) return;
          if (e.pointerType === "mouse") game.current?.pointerDown(...spot(e), true);
          else tap.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          game.current?.pointerUp();
          const t = tap.current;
          tap.current = null;
          if (t && !paused && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 10) {
            game.current?.pointerDown(...spot(e), false);
            game.current?.pointerLeave();
          }
        }}
        onPointerCancel={() => {
          tap.current = null;
          game.current?.pointerUp();
        }}
      />

      <div className="judul">
        <h1>{CONTACT.name}</h1>
        <p>
          Full-stack developer dari Tangerang. Tiap bangunan di sini berisi satu proyek saya.
        </p>
      </div>

      <div className="hud">
        <p className="hud-angka">
          <span className="gem" aria-hidden="true" />
          <span>
            <span className="sr-only">Gem terkumpul: </span>
            {hud.gems}
          </span>
        </p>
        <p className="hud-angka">
          Mampir {hud.visited.length}/{PLACES.length}
        </p>
        <button type="button" className="tombol tombol-kecil" disabled={!live} onClick={() => open("peta")}>
          Peta
        </button>
        <button
          type="button"
          className="tombol tombol-kecil"
          disabled={!live || paused}
          onClick={() => {
            const next = WEATHERS[(WEATHERS.indexOf(weather) + 1) % WEATHERS.length];
            setWeather(next);
            game.current?.setWeather(next);
          }}
        >
          Cuaca<span className="sr-only">, sekarang {weather}</span>
        </button>
      </div>

      {status !== "ready" && (
        <p className="dunia-status" role="status">
          {status === "loading" ? "Menyusun blok dunia..." : "Dunianya gagal dimuat. Muat ulang halaman, atau baca proyeknya langsung di bawah."}
        </p>
      )}
      {live && paused && (
        <div className="dunia-status">
          <p>Dunianya sedang dijeda.</p>
          <button type="button" className="tombol" onClick={() => setPaused(false)}>
            Lanjut main
          </button>
        </div>
      )}

      <div className="kendali">
        <div className="masuk" aria-live="polite">
          {hud.near && !paused && (
            <button type="button" className="tombol" onClick={() => game.current?.enter(hud.near!)}>
              Buka {label(hud.near)} <kbd>E</kbd>
            </button>
          )}
        </div>
        <div className="hotbar" role="group" aria-label="Barang di tangan">
          {ITEMS.map((it) => (
            <button
              key={it.id}
              type="button"
              aria-pressed={hud.item === it.id}
              aria-label={it.id === "tangan" ? "Tangan, untuk memukul" : `${it.label}, sisa ${hud.stock[it.id]}`}
              onClick={(e) => {
                game.current?.select(it.id);
                if (e.detail > 0) canvas.current?.focus({ preventScroll: true });
              }}
            >
              {it.img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/assets/game/item-${it.img}.png`} width={32} height={32} alt="" />
              ) : (
                <span className="kepal" aria-hidden="true" />
              )}
              {it.id !== "tangan" && <span className="hotbar-isi">{hud.stock[it.id]}</span>}
            </button>
          ))}
        </div>
        <p className="bantuan">
          <kbd>A</kbd> <kbd>D</kbd> jalan, <kbd>Spasi</kbd> lompat, klik blok untuk memukul
        </p>
        <a className="turun" href="#proyek">
          Baca proyek saja
        </a>
        <div className="sentuh">
          <div>
            <button type="button" aria-label="Jalan ke kiri" {...hold("left")}><i className="panah kiri" /></button>
            <button type="button" aria-label="Jalan ke kanan" {...hold("right")}><i className="panah kanan" /></button>
          </div>
          <div>
            <button type="button" {...hold("punch")}>Pukul</button>
            <button type="button" {...hold("jump")}>Lompat</button>
          </div>
        </div>
      </div>

      <dialog
        ref={dialog}
        className="jendela"
        aria-labelledby="jendela-judul"
        onClose={() => {
          setView(null);
          game.current?.resume();
          canvas.current?.focus({ preventScroll: true });
        }}
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        {view && (
          <div className="jendela-isi">
            <header>
              <h2 id="jendela-judul">
                {view === "peta" ? "Mau ke mana?" : view === "juara3" ? AWARD.title : view === "kontak" ? "Kirim surat" : project!.title}
              </h2>
              <button type="button" className="tombol tombol-kecil" onClick={close}>
                Tutup
              </button>
            </header>
            {view === "peta" && (
              <ul className="peta">
                {PLACES.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="tombol tombol-lebar"
                      onClick={() => {
                        close();
                        setPaused(false);
                        game.current?.warp(p.id);
                      }}
                    >
                      {p.label}
                      {hud.visited.includes(p.id) && <small>sudah mampir</small>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {project && (
              <>
                <Shot picture={project.pictures[0]} sizes="(min-width: 700px) 620px, 92vw" priority />
                <p>{project.summary}</p>
                <p className="jendela-aksi">
                  <a className="tombol" href={`#${project.id}`} onClick={close}>
                    Lihat detail {project.title}
                  </a>
                  {project.github && (
                    <a className="tautan" href={project.github} target="_blank" rel="noreferrer">
                      Kode di GitHub
                    </a>
                  )}
                </p>
              </>
            )}
            {view === "juara3" && (
              <>
                <Shot picture={AWARD.picture} sizes="(min-width: 700px) 620px, 92vw" priority />
                <p>
                  {AWARD.issuer}, {AWARD.date}. {AWARD.description}
                </p>
              </>
            )}
            {view === "kontak" && (
              <>
                <p>
                  Alamat saya{" "}
                  <a className="tautan" href={`mailto:${CONTACT.email}`}>
                    {CONTACT.email}
                  </a>
                </p>
                <p className="jendela-aksi">
                  <CopyEmail email={CONTACT.email} />
                  <a className="tautan" href={CONTACT.github} target="_blank" rel="noreferrer">
                    GitHub
                  </a>
                  <a className="tautan" href={CONTACT.linkedin} target="_blank" rel="noreferrer">
                    LinkedIn
                  </a>
                </p>
              </>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}
