import { ATLAS, type SpriteName } from "./atlas";

export type PlaceId = "nailslap" | "sirtrw" | "wijayamotor" | "lelanginaja" | "juara3" | "kontak";
export type Item = "tangan" | "tanah" | "kayu" | "batu";
export type Weather = "siang" | "hujan" | "malam";

export type Hud = {
  gems: number;
  visited: PlaceId[];
  near: PlaceId | null;
  item: Item;
  stock: Record<Exclude<Item, "tangan">, number>;
};

type Place = { id: PlaceId; label: string; sprite: SpriteName; x: number; w: number; doorX: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; size: number; g: number };
type Drop = { x: number; y: number; vx: number; vy: number; kind: "gem" | "tanah" | "kayu" | "batu"; t: number; still?: boolean };
type Body = { x: number; y: number; w: number; h: number; vx: number; vy: number; ground: boolean };
type Hen = Body & { dir: 1 | -1; t: number; cluck: number };
type Tree = { x: number; ripe: boolean; t: number; shake: number };

const T = 16;
const W = 94;
const H = 42;
const G = 30;
const REACH = 4.6 * T;
const AIR = 0;
const TILE: Record<number, SpriteName> = { 1: "dirt", 2: "dirt2", 3: "grass", 4: "stone", 5: "wood", 6: "ore", 7: "hard" };
const HP: Record<number, number> = { 1: 3, 2: 3, 3: 3, 4: 5, 5: 3, 6: 5 };
const CRUMBS: Record<number, string[]> = {
  1: ["#9a6238", "#87522c", "#ad7345"],
  2: ["#9a6238", "#87522c", "#ad7345"],
  3: ["#62c63c", "#93e658", "#9a6238"],
  4: ["#8b909c", "#aab0bb", "#6d7280"],
  5: ["#c98a48", "#e6ad68", "#94602c"],
  6: ["#56d3ff", "#8b909c", "#1f8fd6"],
  7: ["#75636c"],
};
const DROP: Record<number, "tanah" | "kayu" | "batu"> = { 1: "tanah", 2: "tanah", 3: "tanah", 4: "batu", 5: "kayu", 6: "batu" };
const PLACE_TILE = { tanah: 1, kayu: 5, batu: 4 } as const;

export const PLACES: Place[] = [
  { id: "nailslap", label: "NailSlap", sprite: "b_nailslap", x: 9 * T, w: 84, doorX: 42 },
  { id: "sirtrw", label: "SIRTRW", sprite: "b_sirtrw", x: 30 * T, w: 92, doorX: 46 },
  { id: "wijayamotor", label: "Wijaya Motor", sprite: "b_wijayamotor", x: 47 * T, w: 100, doorX: 79 },
  { id: "lelanginaja", label: "LelanginAja", sprite: "b_lelanginaja", x: 63 * T, w: 92, doorX: 46 },
  { id: "juara3", label: "Juara 3", sprite: "podium", x: 76 * T, w: 44, doorX: -12 },
  { id: "kontak", label: "Kontak", sprite: "mailbox", x: 84 * T, w: 26, doorX: -12 },
];

const GREETING: Record<PlaceId, string> = {
  nailslap: "Ini salon kukunya. Masuk aja.",
  sirtrw: "Balai warga RT/RW.",
  wijayamotor: "Bengkel. Ada mobil lagi diservis.",
  lelanginaja: "Tempat lelang barang.",
  juara3: "Piala lomba web developer!",
  kontak: "Kirim surat ke saya di sini.",
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const star = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Bentuk permukaan: baris blok teratas di tiap kolom. */
function surface() {
  const top = new Array<number>(W).fill(G);
  const set = (x: number, rows: number[]) => rows.forEach((r, i) => (top[x + i] = r));
  set(22, [29, 28, 28, 29]);
  set(40, [31, 32, 32, 31]);
  set(56, [29, 28, 28, 28, 29]);
  set(80, [29, 29]);
  return top;
}

export class Game {
  private ctx: CanvasRenderingContext2D;
  private atlas: HTMLImageElement;
  private tiles = new Uint8Array(W * H);
  private top = surface();
  private hurt = new Map<number, { hp: number; t: number }>();
  private wall: HTMLCanvasElement;
  private scale = 3;
  private vw = 0;
  private vh = 0;
  private cam = { x: 0, y: 0, shake: 0 };
  private player: Body & { face: 1 | -1; step: number; punch: number; squash: number; blink: number; walk: number };
  private hens: Hen[] = [];
  private trees: Tree[] = [];
  private bits: Particle[] = [];
  private drops: Drop[] = [];
  private bubble = { text: "", t: 0, hold: 0 };
  private warpState: { t: number; to: number; done: boolean } | null = null;
  private goal: { x: number; stuck: number } | null = null;
  private pointer = { x: 0, y: 0, inside: false, down: false };
  private keys = { left: false, right: false, jump: false, punch: false };
  private cooldown = 0;
  private jumpBuffer = 0;
  private coyote = 0;
  private time = 0;
  private party = 0;
  private finished = false;
  private weather: Weather = "siang";
  private night = 0;
  private rain = 0;
  private font = "sans-serif";
  private raf = 0;
  private last = 0;
  private greeted: PlaceId | null = null;
  private hud: Hud = { gems: 0, visited: [], near: null, item: "tangan", stock: { tanah: 12, kayu: 12, batu: 6 } };

  /** Dialog sedang terbuka: dunia tetap hidup, kendali dimatikan. */
  frozen = false;
  /** Gerak hiasan (awan, hujan, guncangan). Mati kalau sistem meminta gerak minimal. */
  ambient = true;

  constructor(
    private canvas: HTMLCanvasElement,
    atlas: HTMLImageElement,
    private on: { hud: (h: Hud) => void; open: (id: PlaceId) => void },
  ) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.atlas = atlas;
    this.font = getComputedStyle(canvas).fontFamily;
    this.player = {
      x: 4 * T + 6, y: G * T - 27, w: 11, h: 27, vx: 0, vy: 0, ground: true,
      face: 1, step: 0, punch: 0, squash: 0, blink: 2, walk: 0,
    };
    this.wall = this.makeWall();
    this.build();
    this.resize();
    this.cam.x = this.camTarget().x;
    this.cam.y = this.camTarget().y;
    this.emit();
  }

  /* ── Menyusun dunia ─────────────────────────────────────────────── */
  private makeWall() {
    const c = document.createElement("canvas");
    c.width = c.height = T;
    const x = c.getContext("2d")!;
    const [sx, sy, w, h] = ATLAS.dirt;
    x.drawImage(this.atlas, sx, sy, w, h, 0, 0, T, T);
    x.fillStyle = "rgba(30,14,12,.58)";
    x.fillRect(0, 0, T, T);
    return c;
  }

  private build() {
    for (let x = 0; x < W; x++) {
      for (let y = 0; y < H; y++) {
        const d = y - this.top[x];
        let v = AIR;
        if (d === 0) v = 3;
        else if (d > 0) {
          const n = (x * 73856093) ^ (y * 19349663);
          const r = Math.abs(n % 100);
          v = d > 3 && r < 45 ? 4 : d > 2 && r > 90 ? 6 : r % 3 === 0 ? 2 : 1;
          if (d > 6 && v !== 6) v = 4;
        }
        if (y >= H - 1 || ((x === 0 || x === W - 1) && y >= 0)) v = 7;
        this.tiles[y * W + x] = v;
      }
    }
    const put = (x: number, y: number, n: number, v: number) => {
      for (let i = 0; i < n; i++) this.tiles[y * W + x + i] = v;
    };
    put(25, 25, 3, 5);
    put(41, 28, 2, 5);
    put(55, 25, 2, 5);
    put(58, 22, 4, 3);
    put(59, 23, 2, 1);
    put(69, 26, 3, 5);
    for (const [x, y] of [[25, 24], [26, 24], [27, 24], [41, 27], [42, 27], [58, 21], [59, 21], [60, 21], [61, 21], [69, 25], [70, 25], [71, 25], [15, 29], [20, 29]])
      this.drops.push({ x: x * T + 8, y: y * T + 8, vx: 0, vy: 0, kind: "gem", t: x * 0.13, still: true });
    this.trees = [16 * T, 72.5 * T, 88 * T].map((x) => ({ x, ripe: true, t: 0, shake: 0 }));
    for (const x of [23, 38, 81])
      this.hens.push({ x: x * T, y: 24 * T, w: 13, h: 13, vx: 0, vy: 0, ground: false, dir: 1, t: 1, cluck: 0 });
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(1, Math.round(box.width * dpr));
    const h = Math.max(1, Math.round(box.height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.scale = Math.max(1, Math.round(Math.min(h / (box.height < 420 ? 185 : 262), w / 190)));
    this.vw = w / this.scale;
    this.vh = h / this.scale;
    this.cam.x = clamp(this.cam.x, 0, Math.max(0, W * T - this.vw));
    this.draw();
  }

  /* ── Siklus ─────────────────────────────────────────────────────── */
  start() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      this.advance(clamp((now - this.last) / 1000, 0, 0.05));
      this.last = now;
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  advance(dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.0125));
    for (let i = 0; i < n; i++) this.update(dt / n);
    this.draw();
  }

  private emit() {
    this.on.hud({ ...this.hud, visited: [...this.hud.visited], stock: { ...this.hud.stock } });
  }

  /* ── Kendali dari luar ──────────────────────────────────────────── */
  key(name: "left" | "right" | "jump" | "punch", down: boolean) {
    if (down && this.frozen) return;
    if (name === "jump" && down && !this.keys.jump) this.jumpBuffer = 0.14;
    if (down) this.goal = null;
    this.keys[name] = down;
  }

  releaseAll() {
    this.keys = { left: false, right: false, jump: false, punch: false };
    this.pointer.down = false;
    this.goal = null;
  }

  select(item: Item) {
    this.hud.item = item;
    this.emit();
  }

  setWeather(w: Weather) {
    this.weather = w;
    if (!this.ambient) {
      this.night = w === "malam" ? 1 : 0;
      this.rain = w === "hujan" ? 1 : 0;
    }
    this.say(w === "hujan" ? "Yah, hujan. Jemuran!" : w === "malam" ? "Udah malam aja." : "Cerah lagi.");
  }

  enter(id: PlaceId) {
    if (!this.hud.visited.includes(id)) {
      this.hud.visited.push(id);
      this.finished = this.hud.visited.length === PLACES.length;
      this.emit();
    }
    this.releaseAll();
    this.on.open(id);
  }

  /** Dipanggil saat dialog ditutup. */
  resume() {
    this.frozen = false;
    if (!this.finished) return;
    this.finished = false;
    this.party = 5;
    this.say("Semua tempat sudah dikunjungi. Makasih sudah mampir!");
  }

  warp(id: PlaceId) {
    const p = PLACES.find((q) => q.id === id)!;
    this.releaseAll();
    this.warpState = { t: 0, to: p.x + p.doorX - 6, done: false };
    this.burst(this.player.x + 6, this.player.y + 14, ["#8ce6ff", "#ffffff", "#29a9ee"], 22, 90);
  }

  say(text: string) {
    this.bubble = { text, t: 0, hold: 2 + text.length * 0.06 };
  }

  pointerMove(x: number, y: number) {
    const s = this.canvas.width / this.canvas.getBoundingClientRect().width / this.scale;
    this.pointer.x = x * s;
    this.pointer.y = y * s;
    this.pointer.inside = true;
    this.canvas.style.cursor = this.placeAt(this.worldPointer()) || this.henAt(this.worldPointer()) ? "pointer" : "crosshair";
  }

  pointerLeave() {
    this.pointer.inside = false;
    this.pointer.down = false;
  }

  pointerDown(x: number, y: number, hold: boolean) {
    this.pointerMove(x, y);
    if (this.frozen || this.warpState) return;
    const at = this.worldPointer();
    const hen = this.henAt(at);
    if (hen) return this.scare(hen);
    const place = this.placeAt(at);
    if (place) return this.enter(place.id);
    this.pointer.down = hold;
    if (this.inReach(at)) this.hitAt(at.x, at.y);
    else this.goal = { x: at.x - 6, stuck: 0 };
  }

  pointerUp() {
    this.pointer.down = false;
  }

  private worldPointer() {
    return { x: this.pointer.x + this.cam.x, y: this.pointer.y + this.cam.y };
  }

  private inReach(p: { x: number; y: number }) {
    return Math.hypot(p.x - this.player.x - 6, p.y - this.player.y - 13) < REACH;
  }

  private placeAt(p: { x: number; y: number }) {
    return PLACES.find((q) => {
      const h = ATLAS[q.sprite][3];
      return p.x > q.x && p.x < q.x + q.w && p.y > G * T - h - 16 && p.y < G * T;
    });
  }

  private henAt(p: { x: number; y: number }) {
    return this.hens.find((h) => p.x > h.x - 5 && p.x < h.x + 18 && p.y > h.y - 6 && p.y < h.y + 16);
  }

  /* ── Aturan dunia ───────────────────────────────────────────────── */
  private at(tx: number, ty: number) {
    if (tx < 0 || tx >= W || ty >= H) return 7;
    return ty < 0 ? (tx === 0 || tx === W - 1 ? 7 : AIR) : this.tiles[ty * W + tx];
  }

  private locked(tx: number, ty: number) {
    return PLACES.some((p) => {
      const h = ATLAS[p.sprite][3];
      return (tx + 1) * T > p.x && tx * T < p.x + p.w && ty <= G + 1 && (ty + 1) * T > G * T - h;
    });
  }

  private hits(b: Body, x: number, y: number) {
    for (let ty = Math.floor(y / T); ty <= Math.floor((y + b.h - 0.01) / T); ty++)
      for (let tx = Math.floor(x / T); tx <= Math.floor((x + b.w - 0.01) / T); tx++) if (this.at(tx, ty)) return true;
    return false;
  }

  private move(b: Body, dt: number, climb = false) {
    let step = 0;
    let blocked = false;
    const nx = b.x + b.vx * dt;
    if (!this.hits(b, nx, b.y)) b.x = nx;
    else if (climb && b.ground && !this.hits(b, nx, b.y - T) && !this.hits(b, b.x, b.y - T)) {
      b.x = nx;
      b.y -= T;
      step = T;
    } else {
      blocked = b.vx !== 0;
      b.vx = 0;
    }
    const ny = b.y + b.vy * dt;
    b.ground = false;
    if (!this.hits(b, b.x, ny)) b.y = ny;
    else {
      if (b.vy > 0) {
        b.y = Math.floor((ny + b.h) / T) * T - b.h;
        if (this.hits(b, b.x, b.y)) b.y -= T;
        b.ground = true;
      } else b.y = Math.ceil(ny / T) * T;
      b.vy = 0;
    }
    return { step, blocked };
  }

  private hitAt(x: number, y: number) {
    if (this.cooldown > 0) return;
    this.cooldown = 0.2;
    const p = this.player;
    p.punch = 0.17;
    if (Math.abs(x - p.x - 6) > 5) p.face = x > p.x + 6 ? 1 : -1;
    const tx = Math.floor(x / T);
    const ty = Math.floor(y / T);
    const v = this.at(tx, ty);
    const k = ty * W + tx;

    if (this.hud.item !== "tangan") {
      const item = this.hud.item;
      if (v !== AIR) return;
      if (this.locked(tx, ty)) return this.say("Area ini dikunci.");
      if (this.hud.stock[item] < 1) return this.say("Bloknya habis. Gali dulu.");
      const overlap = (b: Body) => b.x < (tx + 1) * T && b.x + b.w > tx * T && b.y < (ty + 1) * T && b.y + b.h > ty * T;
      if (overlap(p) || ty < 0) return;
      this.tiles[k] = PLACE_TILE[item];
      this.hud.stock[item]--;
      this.burst(tx * T + 8, ty * T + 8, ["#ffffff", "#fff4dc"], 6, 40);
      return this.emit();
    }

    const tree = this.trees.find((t) => x > t.x && x < t.x + 48 && y > G * T - 60 && y < G * T);
    if (v === AIR) {
      if (tree) this.shakeTree(tree);
      return;
    }
    this.burst(tx * T + 8, ty * T + 8, CRUMBS[v], 4, 55);
    if (v === 7) return this.say("Batu paling dasar. Keras banget.");
    if (this.locked(tx, ty)) return this.say("Fondasi bangunan, tidak bisa digali.");
    const hp = (this.hurt.get(k)?.hp ?? HP[v]) - 1;
    if (hp > 0) {
      this.hurt.set(k, { hp, t: 4 });
      return;
    }
    this.hurt.delete(k);
    this.tiles[k] = AIR;
    this.burst(tx * T + 8, ty * T + 8, CRUMBS[v], 14, 110);
    if (this.ambient) this.cam.shake = 0.12;
    this.drop(tx * T + 8, ty * T + 8, DROP[v]);
    const gems = v === 6 ? 3 : Math.random() < 0.35 ? 1 : 0;
    for (let i = 0; i < gems; i++) this.drop(tx * T + 8, ty * T + 8, "gem");
  }

  private drop(x: number, y: number, kind: Drop["kind"]) {
    this.drops.push({ x, y, vx: rand(-45, 45), vy: rand(-120, -60), kind, t: 0 });
  }

  private shakeTree(t: Tree) {
    t.shake = 0.35;
    this.burst(t.x + 24, G * T - 36, ["#62c63c", "#3fa63c", "#93e658"], 8, 60);
    if (!t.ripe) return this.say("Gemnya belum tumbuh lagi.");
    t.ripe = false;
    t.t = 14;
    for (let i = 0; i < 5; i++) this.drop(t.x + rand(8, 40), G * T - rand(28, 52), "gem");
  }

  private scare(h: Hen) {
    h.vy = -190;
    h.dir = h.x > this.player.x ? 1 : -1;
    h.t = 1.5;
    h.cluck = 1.1;
    this.burst(h.x + 6, h.y + 6, ["#fffaf0", "#e8dcc8"], 8, 60);
  }

  private burst(x: number, y: number, colors: string[], n: number, speed: number, g = 380) {
    for (let i = 0; i < (this.ambient ? n : Math.ceil(n / 3)); i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(0.3, 1) * speed;
      const life = rand(0.35, 0.8);
      this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.4, life, max: life, color: colors[(Math.random() * colors.length) | 0], size: Math.random() < 0.4 ? 3 : 2, g });
    }
  }

  private camTarget() {
    const p = this.player;
    return {
      x: clamp(p.x + 6 + p.face * 18 - this.vw / 2, 0, Math.max(0, W * T - this.vw)),
      y: clamp(p.y + 14 - this.vh * 0.64, -400, H * T - this.vh),
    };
  }

  private update(dt: number) {
    const p = this.player;
    this.time += dt;
    this.cooldown -= dt;
    this.jumpBuffer -= dt;
    p.punch -= dt;
    p.squash = Math.max(0, p.squash - dt);
    p.step = Math.max(0, p.step - dt * 130);
    p.blink -= dt;
    if (p.blink < -0.12) p.blink = rand(1.5, 4);
    this.cam.shake = Math.max(0, this.cam.shake - dt);
    this.night += ((this.weather === "malam" ? 1 : 0) - this.night) * Math.min(1, dt * 1.8);
    this.rain += ((this.weather === "hujan" ? 1 : 0) - this.rain) * Math.min(1, dt * 1.8);

    // Berjalan ke titik yang diklik
    let dir = this.frozen ? 0 : Number(this.keys.right) - Number(this.keys.left);
    if (this.goal && !dir && !this.frozen) {
      const d = this.goal.x - p.x;
      if (Math.abs(d) < 4 || this.goal.stuck > 0.5) this.goal = null;
      else dir = Math.sign(d);
    }

    if (this.warpState) {
      const w = this.warpState;
      w.t += dt;
      dir = 0;
      if (!w.done && w.t > 0.3) {
        w.done = true;
        p.x = w.to;
        p.y = G * T - p.h;
        while (this.hits(p, p.x, p.y) && p.y > 0) p.y -= T;
        p.vx = p.vy = 0;
      }
      if (w.t > 0.75) {
        this.warpState = null;
        this.burst(p.x + 6, p.y + 14, ["#8ce6ff", "#ffffff", "#29a9ee"], 22, 90);
      }
    }

    if (dir) p.face = dir as 1 | -1;
    p.vx += (dir * 112 - p.vx) * Math.min(1, dt * (p.ground ? 14 : 8));
    if (Math.abs(p.vx) < 2) p.vx = 0;
    this.coyote = p.ground ? 0.09 : this.coyote - dt;
    if (this.jumpBuffer > 0 && this.coyote > 0 && !this.frozen) {
      p.vy = -325;
      this.jumpBuffer = this.coyote = 0;
      this.burst(p.x + 6, p.y + p.h, ["#fff4dc", "#e6ad68"], 5, 35);
    }
    if (!this.keys.jump && p.vy < -140) p.vy = -140;
    p.vy = Math.min(460, p.vy + 900 * dt);
    const fall = p.vy;
    const was = p.ground;
    const r = this.move(p, dt, true);
    p.step += r.step;
    if (this.goal) this.goal.stuck = r.blocked ? this.goal.stuck + dt : 0;
    if (p.ground && !was && fall > 120) {
      p.squash = 0.12;
      this.burst(p.x + 6, p.y + p.h, ["#fff4dc", "#e6ad68"], 6, 45);
    }
    const before = Math.floor(p.walk);
    p.walk = Math.abs(p.vx) > 12 ? p.walk + dt * 10 : 0;
    if (this.ambient && p.ground && Math.floor(p.walk) !== before && Math.floor(p.walk) % 3 === 0 && p.vx)
      this.burst(p.x + 6, p.y + p.h, ["#fff4dc"], 2, 18);
    if (p.y > H * T) p.y = 0;

    // Memukul: tahan mouse atau tombol pukul
    if (!this.frozen && !this.warpState && this.cooldown <= 0) {
      if (this.pointer.down) {
        const at = this.worldPointer();
        if (this.inReach(at) && !this.placeAt(at)) this.hitAt(at.x, at.y);
      } else if (this.keys.punch) this.punchFront();
    }

    // Tempat terdekat
    const near = PLACES.find((q) => Math.abs(p.x + 6 - q.x - q.doorX) < 26 && p.y + p.h > G * T - 30 && p.y < G * T) ?? null;
    if ((near?.id ?? null) !== this.hud.near) {
      this.hud.near = near?.id ?? null;
      this.emit();
      if (near && this.greeted !== near.id && !this.frozen) {
        this.greeted = near.id;
        this.say(GREETING[near.id]);
      }
    }

    this.updateActors(dt);
    this.updateBits(dt);

    if (this.bubble.text) {
      this.bubble.t += dt;
      if (this.bubble.t > this.bubble.hold) this.bubble.text = "";
    }
    if (this.party > 0) {
      const n = Math.floor(this.party * 4);
      this.party -= dt;
      if (Math.floor(this.party * 4) !== n)
        this.burst(this.cam.x + rand(0.15, 0.85) * this.vw, this.cam.y + rand(0.15, 0.5) * this.vh, ["#ffd23f", "#e2558c", "#56d3ff", "#ffffff", "#93e658"], 34, 130, 160);
    }

    const c = this.camTarget();
    const k = 1 - Math.exp(-dt * (this.warpState ? 7 : 5));
    this.cam.x += (c.x - this.cam.x) * k;
    this.cam.y += (c.y - this.cam.y) * k;
  }

  private punchFront() {
    const p = this.player;
    const fx = p.x + 6 + p.face * 14;
    const hen = this.hens.find((h) => Math.abs(h.x + 6 - fx) < 16 && Math.abs(h.y - p.y - 14) < 20);
    if (hen) {
      this.cooldown = 0.25;
      p.punch = 0.17;
      return this.scare(hen);
    }
    const spots = [[fx, p.y + 20], [fx, p.y + 6], [fx, p.y + p.h + 6], [p.x + 6, p.y + p.h + 6]];
    const placing = this.hud.item !== "tangan";
    const spot = spots.find(([x, y]) => (this.at(Math.floor(x / T), Math.floor(y / T)) === AIR) === placing);
    const s = spot && !(this.trees.some((t) => fx > t.x + 8 && fx < t.x + 40) && !placing) ? spot : spots[0];
    this.hitAt(s[0], s[1]);
  }

  private updateActors(dt: number) {
    for (const h of this.hens) {
      h.t -= dt;
      h.cluck -= dt;
      if (h.t < 0) {
        h.t = rand(0.8, 2.6);
        h.dir = Math.random() < 0.5 ? 1 : -1;
        if (Math.random() < 0.4) h.vx = 0;
      }
      const walking = this.ambient || h.cluck > 0;
      h.vx = walking && h.t % 1.3 > 0.45 ? h.dir * (h.cluck > 0 ? 70 : 20) : 0;
      h.vy = Math.min(400, h.vy + 800 * dt);
      if (this.move(h, dt, true).blocked) h.dir = -h.dir as 1 | -1;
      if (h.y > H * T) h.y = 0;
    }
    for (const t of this.trees) {
      t.shake = Math.max(0, t.shake - dt);
      if (!t.ripe && (t.t -= dt) < 0) t.ripe = true;
    }
    this.hurt.forEach((d, k) => {
      if ((d.t -= dt) < 0) this.hurt.delete(k);
    });

    const p = this.player;
    this.drops = this.drops.filter((d) => {
      d.t += dt;
      const dx = p.x + 6 - d.x;
      const dy = p.y + 14 - d.y;
      const far = Math.hypot(dx, dy);
      if (d.t > 0.35 && far < 13) {
        if (d.kind === "gem") this.hud.gems++;
        else this.hud.stock[d.kind]++;
        this.burst(d.x, d.y, d.kind === "gem" ? ["#8ce6ff", "#ffffff"] : ["#fff4dc"], 5, 45);
        this.emit();
        return false;
      }
      if (d.t > 0.35 && far < 42) {
        d.still = false;
        d.vx = (dx / far) * 170;
        d.vy = (dy / far) * 170;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      } else if (!d.still) {
        d.vy = Math.min(300, d.vy + 600 * dt);
        d.vx *= 1 - dt * 2;
        if (!this.at(Math.floor((d.x + d.vx * dt) / T), Math.floor(d.y / T))) d.x += d.vx * dt;
        if (!this.at(Math.floor(d.x / T), Math.floor((d.y + 5 + d.vy * dt) / T))) d.y += d.vy * dt;
        else {
          d.vy = 0;
          d.vx *= 1 - dt * 8;
        }
      }
      return true;
    });
  }

  private updateBits(dt: number) {
    if (this.ambient && this.rain > 0.1)
      for (let i = 0; i < 2; i++)
        if (Math.random() < dt * 60) {
          const x = this.cam.x + Math.random() * this.vw;
          const tx = clamp(Math.floor(x / T), 0, W - 1);
          this.bits.push({ x, y: this.top[tx] * T - 1, vx: rand(-20, 20), vy: -35, life: 0.25, max: 0.25, color: "#d9f3ff", size: 1, g: 300 });
        }
    this.bits = this.bits.filter((b) => {
      b.life -= dt;
      b.vy += b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      return b.life > 0;
    });
  }

  /* ── Menggambar ─────────────────────────────────────────────────── */
  private spr(name: SpriteName, x: number, y: number, flip = false) {
    const [sx, sy, w, h] = ATLAS[name];
    const s = this.scale;
    x = Math.round(x * s) / s;
    y = Math.round(y * s) / s;
    if (!flip) return this.ctx.drawImage(this.atlas, sx, sy, w, h, x, y, w, h);
    this.ctx.save();
    this.ctx.translate(x + w, y);
    this.ctx.scale(-1, 1);
    this.ctx.drawImage(this.atlas, sx, sy, w, h, 0, 0, w, h);
    this.ctx.restore();
  }

  draw() {
    const { ctx, scale: s, vw, vh } = this;
    const snap = (v: number) => Math.round(v * s) / s;
    const shake = this.cam.shake > 0 ? Math.sin(this.time * 90) * this.cam.shake * 12 : 0;
    const cx = snap(this.cam.x);
    const cy = snap(this.cam.y + shake);
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.imageSmoothingEnabled = false;
    this.drawSky(cx, cy);

    ctx.save();
    ctx.translate(-cx, -cy);
    const x0 = Math.max(0, Math.floor(cx / T));
    const x1 = Math.min(W - 1, Math.floor((cx + vw) / T));
    const y0 = Math.floor(cy / T);
    const y1 = Math.min(H - 1, Math.floor((cy + vh) / T));

    for (let x = x0; x <= x1; x++)
      for (let y = Math.max(y0, this.top[x]); y <= y1; y++) if (!this.at(x, y)) ctx.drawImage(this.wall, x * T, y * T);

    this.drawScenery();

    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const v = this.at(x, y);
        if (!v) continue;
        this.spr(TILE[v], x * T, y * T);
        const d = this.hurt.get(y * W + x);
        if (d) this.spr(`crack${clamp(Math.floor((1 - d.hp / HP[v]) * 3), 0, 2)}` as SpriteName, x * T, y * T);
      }

    for (const d of this.drops) {
      const bob = d.still && this.ambient ? Math.sin(this.time * 3 + d.x) * 2 : 0;
      if (d.kind === "gem") this.spr(`gem${this.ambient ? Math.floor(this.time * 6 + d.x) % 4 : 0}` as SpriteName, d.x - 6, d.y - 6 + bob);
      else {
        const [sx, sy, w, h] = ATLAS[TILE[PLACE_TILE[d.kind]]];
        ctx.drawImage(this.atlas, sx, sy, w, h, d.x - 4, d.y - 4, 8, 8);
      }
    }
    for (const h of this.hens) this.spr(h.vx && Math.floor(this.time * 8) % 2 ? "hen1" : "hen0", h.x - 3, h.y - 3, h.dir < 0);
    this.drawPlayer();
    for (const b of this.bits) {
      ctx.globalAlpha = Math.min(1, (b.life / b.max) * 2);
      ctx.fillStyle = b.color;
      ctx.fillRect(snap(b.x), snap(b.y), b.size, b.size);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    this.drawWeather(cx, cy);
    ctx.save();
    ctx.translate(-cx, -cy);
    this.drawLabels(cx, cy);
    ctx.restore();
  }

  private drawSky(cx: number, cy: number) {
    const { ctx, vw, vh, night, rain } = this;
    const mix = (a: number[], b: number[], c: number[]) =>
      `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * night + (c[i] - v) * rain * (1 - night))).join(",")})`;
    const horizon = G * T - cy;
    const g = ctx.createLinearGradient(0, 0, 0, Math.max(1, horizon));
    g.addColorStop(0, mix([64, 168, 232], [24, 28, 84], [104, 128, 158]));
    g.addColorStop(1, mix([190, 236, 250], [92, 78, 150], [168, 188, 202]));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, vw, vh);

    if (night > 0.05) {
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 46; i++) {
        ctx.globalAlpha = night * (this.ambient ? 0.55 + 0.45 * Math.sin(this.time * 2 + i * 1.7) : 0.8);
        ctx.fillRect(((star(i, 1) * vw - cx * 0.04) % vw + vw) % vw, star(i, 2) * Math.max(20, horizon - 60), i % 5 ? 1 : 2, i % 5 ? 1 : 2);
      }
      ctx.globalAlpha = 1;
    }
    // Matahari, berganti bulan saat malam
    const sx = vw * 0.8;
    const sy = Math.max(38, horizon - 150);
    const disc = (r: number, color: string) => {
      ctx.fillStyle = color;
      for (let y = -r; y < r; y += 2) {
        const w = Math.round(Math.sqrt(r * r - (y + 1) * (y + 1)));
        ctx.fillRect(Math.round(sx) - w, Math.round(sy) + y, w * 2, 2);
      }
    };
    ctx.globalAlpha = 1 - rain * 0.8;
    disc(15, night > 0.5 ? "#c9cdf0" : "#ffe680");
    disc(12, night > 0.5 ? "#f2f3ff" : "#ffd23f");
    ctx.globalAlpha = 1;

    for (let i = 0; i < 7; i++) {
      const name: SpriteName = i % 2 ? "cloud1" : "cloud0";
      const span = vw + 160;
      const drift = this.ambient ? this.time * (3 + (i % 3) * 2) : 0;
      const x = ((((i * 131 + drift - cx * (0.08 + (i % 3) * 0.04)) % span) + span) % span) - 80;
      ctx.globalAlpha = 0.92 - night * 0.6;
      this.spr(name, x, Math.max(4, horizon - 235 + ((i * 47) % 110)));
    }
    ctx.globalAlpha = 1;
    for (const [name, speed, lift] of [["hills_far", 0.2, 84], ["hills_near", 0.42, 48]] as const) {
      const off = -((cx * speed) % 256);
      for (let x = off; x < vw; x += 256) this.spr(name, x, horizon - lift);
    }
    ctx.fillStyle = "#5fb98a";
    ctx.fillRect(0, horizon + 11, vw, Math.max(0, vh - horizon));
  }

  private drawScenery() {
    const base = G * T;
    const t = this.ambient ? this.time : 0;
    for (const x of [20.4, 28, 44.5, 54, 78.9]) this.spr("bush", x * T, base - 15);
    [7.4, 14.6, 21.2, 36.6, 45.6, 62, 69.4, 71.4, 86.6].forEach((x, i) =>
      this.spr(i % 2 ? "flower1" : "flower0", x * T + Math.sin(t * 1.6 + x) * 0.7, base - 13),
    );
    this.spr("maindoor", 4 * T, base - 34);
    for (const k of this.trees) this.spr(k.ripe ? "tree1" : "tree0", k.x + Math.sin(k.shake * 50) * k.shake * 8, base - 59);
    this.spr(`flag${Math.floor(t * 6) % 4}` as SpriteName, 37 * T, base - 46);
    for (const p of PLACES) this.spr(p.sprite, p.x, base - ATLAS[p.sprite][3] + 1);

    // Asap cerobong bengkel dan kilau piala
    if (this.ambient) {
      const shop = PLACES[2];
      for (let i = 0; i < 4; i++) {
        const a = (t * 0.35 + i / 4) % 1;
        this.ctx.globalAlpha = (1 - a) * 0.7;
        this.ctx.fillStyle = "#ffffff";
        const r = 3 + a * 6;
        this.ctx.fillRect(Math.round(shop.x + 88 + Math.sin(a * 5 + i) * 4 - r / 2), Math.round(base - 62 - a * 34), Math.round(r), Math.round(r));
      }
      this.ctx.globalAlpha = 1;
      const a = (t * 0.8) % 2;
      if (a < 0.5) {
        this.ctx.fillStyle = "#ffffff";
        const c = PLACES[4];
        const r = Math.round(Math.sin(a * Math.PI * 2) * 4);
        this.ctx.fillRect(c.x + 14 - r, base - 48, r * 2 + 1, 1);
        this.ctx.fillRect(c.x + 14, base - 48 - r, 1, r * 2 + 1);
      }
    }
  }

  private drawPlayer() {
    const p = this.player;
    const { ctx } = this;
    let name: SpriteName = "idle0";
    if (p.punch > 0) name = p.punch > 0.11 ? "punch0" : "punch1";
    else if (!p.ground) name = "jump";
    else if (p.walk) name = `walk${Math.floor(p.walk) % 4}` as SpriteName;
    else if (p.blink < 0) name = "blink";
    else if (this.ambient && this.time % 1.1 > 0.55) name = "idle1";
    const w = this.warpState;
    const k = w ? (w.t < 0.3 ? 1 - w.t / 0.3 : clamp((w.t - 0.5) / 0.25, 0, 1)) : 1;
    if (k <= 0) return;
    const sy = (1 - p.squash * 1.6) * (w ? 1 / Math.max(0.25, k) : 1);
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h + p.step);
    ctx.scale(p.face * k * (1 + p.squash * 1.4), sy);
    this.spr(name, -12, -29);
    ctx.restore();
  }

  private drawWeather(cx: number, cy: number) {
    const { ctx, vw, vh, night, rain } = this;
    if (rain > 0.05) {
      ctx.strokeStyle = "rgba(217,243,255,.75)";
      ctx.lineWidth = 1;
      ctx.globalAlpha = rain;
      ctx.beginPath();
      const t = this.ambient ? this.time : 0;
      for (let i = 0; i < 90; i++) {
        const y = ((i * 71 + t * 420) % (vh + 20)) - 10;
        const x = (((i * 137 - t * 90 - cx) % vw) + vw) % vw;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 2, y + 9);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (night > 0.02) {
      ctx.fillStyle = `rgba(16,14,56,${0.46 * night})`;
      ctx.fillRect(0, 0, vw, vh);
      ctx.globalCompositeOperation = "lighter";
      for (const p of PLACES) {
        const x = p.x + p.doorX - cx;
        const y = G * T - 22 - cy;
        if (x < -80 || x > vw + 80) continue;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 62);
        g.addColorStop(0, `rgba(255,196,96,${0.42 * night})`);
        g.addColorStop(1, "rgba(255,196,96,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - 62, y - 62, 124, 124);
      }
      ctx.globalCompositeOperation = "source-over";
    }
  }

  private box(x: number, y: number, w: number, h: number, fill: string, edge: string) {
    const { ctx } = this;
    ctx.fillStyle = edge;
    ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillRect(x + 1, y, w - 2, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  }

  private drawLabels(cx: number, cy: number) {
    const { ctx } = this;
    const dpr = this.canvas.width / Math.max(1, this.canvas.clientWidth);
    const size = Math.max(7, (19 * dpr) / this.scale);
    ctx.font = `${size}px ${this.font}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    const over = this.pointer.inside && !this.frozen ? this.placeAt(this.worldPointer())?.id : undefined;
    const pad = size * 0.5;
    const h = size * 1.35;

    for (const p of PLACES) {
      const active = this.hud.near === p.id || over === p.id;
      const w = Math.round(ctx.measureText(p.label).width + pad * 2);
      const x = Math.round(p.x + p.w / 2 - w / 2);
      const bob = this.ambient ? Math.sin(this.time * 2.4 + p.x) * 1.6 : 0;
      const y = G * T - ATLAS[p.sprite][3] - h - 5 + (active ? -3 : bob);
      this.box(x, y, w, h, active ? "#ffd23f" : "#3a2216", "#1f120c");
      ctx.fillStyle = active ? "#2b1a22" : "#fff4dc";
      ctx.fillText(p.label, x + w / 2, y + h / 2 + size * 0.06);
    }

    for (const e of this.hens)
      if (e.cluck > 0) {
        const w = ctx.measureText("Petok!").width + pad * 2;
        this.box(e.x + 6 - w / 2, e.y - h - 6, w, h, "#fff4dc", "#2b1a22");
        ctx.fillStyle = "#2b1a22";
        ctx.fillText("Petok!", e.x + 6, e.y - 6 - h / 2);
      }

    // Kotak bidik di blok yang bisa dijangkau
    const at = this.worldPointer();
    if (this.pointer.inside && !this.frozen && !over && this.inReach(at)) {
      const x = Math.floor(at.x / T) * T;
      const y = Math.floor(at.y / T) * T;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
    }

    if (this.bubble.text && !this.warpState) {
      const p = this.player;
      const lines: string[] = [];
      for (const word of this.bubble.text.split(" ")) {
        const l = lines[lines.length - 1];
        if (l !== undefined && (l + " " + word).length <= 26) lines[lines.length - 1] = `${l} ${word}`;
        else lines.push(word);
      }
      const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + pad * 2;
      const lh = size * 0.98;
      const bh = lines.length * lh + pad;
      const x = clamp(p.x + 6 - w / 2, cx + 3, cx + this.vw - w - 3);
      const y = Math.max(cy + 3, p.y - bh - 9);
      this.box(x, y, w, bh, "#fff4dc", "#2b1a22");
      ctx.fillStyle = "#2b1a22";
      ctx.fillRect(p.x + 3, y + bh - 1, 6, 3);
      ctx.fillStyle = "#fff4dc";
      ctx.fillRect(p.x + 4, y + bh - 1, 4, 2);
      ctx.fillStyle = "#2b1a22";
      ctx.textAlign = "left";
      let left = this.ambient ? Math.floor(this.bubble.t * 34) : 999;
      lines.forEach((l, i) => {
        ctx.fillText(l.slice(0, Math.max(0, left)), x + pad, y + pad / 2 + lh * (i + 0.5));
        left -= l.length;
      });
    }
  }
}
