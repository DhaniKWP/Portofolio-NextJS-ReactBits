"use client";

import { useState } from "react";
import { PROJECTS } from "../../data";

type Slot = { name: string; block: "stone" | "grass" | "wood" | "ore"; group: string; note?: string };

const SLOTS: Slot[] = [
  { name: "Laravel", block: "stone", group: "Backend" },
  { name: "Livewire", block: "stone", group: "Backend" },
  { name: "CodeIgniter 4", block: "stone", group: "Backend" },
  { name: "Python Flask", block: "stone", group: "Backend", note: "Saya pakai untuk pengunduh video TikTok." },
  { name: "Java", block: "stone", group: "Backend", note: "Saya pakai untuk aplikasi desktop tugas kuliah." },
  { name: "Node.js", block: "stone", group: "Backend", note: "Belum ada contoh proyeknya di halaman ini." },
  { name: "Tailwind CSS", block: "grass", group: "Frontend" },
  { name: "React", block: "grass", group: "Frontend", note: "Dipakai di portofolio yang sedang Anda buka." },
  { name: "Next.js", block: "grass", group: "Frontend", note: "Dipakai di portofolio yang sedang Anda buka." },
  { name: "Flutter", block: "wood", group: "Mobile", note: "Saya pakai untuk aplikasi pencatat uang Pinkcash." },
  { name: "Kotlin", block: "wood", group: "Mobile", note: "Belum ada contoh proyeknya di halaman ini." },
  { name: "MySQL", block: "ore", group: "Database" },
  { name: "SQLite", block: "ore", group: "Database", note: "Saya pakai untuk aplikasi pencatat uang Pinkcash." },
  { name: "Supabase", block: "ore", group: "Database", note: "Saya pakai untuk aplikasi desktop tugas kuliah." },
];

function detail(slot: Slot) {
  if (slot.note) return slot.note;
  const names = PROJECTS.filter((p) => p.tech.includes(slot.name)).map((p) => p.title);
  return `Dipakai di ${new Intl.ListFormat("id").format(names)}.`;
}

export default function Bag() {
  const [picked, setPicked] = useState(0);
  const slot = SLOTS[picked];
  return (
    <div className="tas">
      <ul className="tas-slot">
        {SLOTS.map((s, i) => (
          <li key={s.name}>
            <button type="button" aria-pressed={i === picked} onClick={() => setPicked(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/assets/game/item-${s.block}.png`} width={32} height={32} alt="" />
              {s.name}
            </button>
          </li>
        ))}
      </ul>
      <p className="tas-info" aria-live="polite">
        <strong>{slot.name}</strong> ({slot.group}). {detail(slot)}
      </p>
    </div>
  );
}
