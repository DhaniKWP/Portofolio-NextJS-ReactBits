import type { PlaceId } from "./components/game/engine";

export type Picture = {
  /** Nama file di public/assets/web tanpa akhiran lebar, contoh: "sirtrw" untuk sirtrw-800.webp */
  name: string;
  alt: string;
  /** Lebar versi yang tersedia, dari kecil ke besar */
  widths: number[];
  /** Ukuran versi terbesar, supaya tata letak tidak bergeser saat gambar dimuat */
  width: number;
  height: number;
};

export type Project = {
  /** Sama dengan id bangunan di dunia game */
  id: Extract<PlaceId, "nailslap" | "sirtrw" | "wijayamotor" | "lelanginaja">;
  title: string;
  year: string;
  context?: string;
  summary: string;
  features: string[];
  tech: string[];
  /** Kosongkan kalau repo-nya privat */
  github?: string;
  /** Isi kalau situsnya sedang online. Tombolnya muncul otomatis. */
  live?: string;
  pictures: Picture[];
};

export const PROJECTS: Project[] = [
  {
    id: "nailslap",
    title: "NailSlap",
    year: "2026",
    context: "Repo privat",
    summary:
      "Sistem kelola studio nail art di Cengkareng. Admin mengetuk kuku satu per satu di layar, harganya langsung terhitung, lalu rinciannya dikirim ke pelanggan lewat WhatsApp.",
    features: [
      "Kalkulator harga nail art per jari",
      "Booking, jadwal slot, dan antrean",
      "Kartu stempel pelanggan dan pengingat",
      "Absensi staf, gaji, stok, dan laporan keuangan",
    ],
    tech: ["Laravel", "Livewire", "Tailwind CSS"],
    pictures: [
      { name: "nailslap", alt: "Halaman depan NailSlap dengan foto nail art bunga merah", widths: [800, 1202], width: 1202, height: 752 },
      { name: "nailslap-kalkulator", alt: "Kalkulator NailSlap: dua kuku ditandai dan totalnya muncul di samping", widths: [800, 1195], width: 1195, height: 752 },
    ],
  },
  {
    id: "sirtrw",
    title: "SIRTRW",
    year: "2026",
    context: "Masih dikembangkan",
    summary:
      "Portal layanan warga untuk lingkungan RT/RW. Warga mengurus surat pengantar dan melapor dari rumah, pengurus mengelola semuanya dari satu dasbor.",
    features: [
      "Pengajuan dan verifikasi surat pengantar",
      "Aduan warga dengan kolom komentar",
      "Catatan kas yang bisa dilihat warga",
      "Peminjaman barang inventaris",
    ],
    tech: ["Laravel", "Blade", "MySQL"],
    github: "https://github.com/DhaniKWP/SIRTRW",
    pictures: [{ name: "sirtrw", alt: "Halaman depan portal digital RT/RW Jalan Nikel", widths: [800, 1600, 2400], width: 2400, height: 1158 }],
  },
  {
    id: "wijayamotor",
    title: "Wijaya Motor",
    year: "2026",
    summary:
      "Situs bengkel Wijaya Motor. Pelanggan memesan jadwal servis dan membeli sparepart, admin membagi tugas mekanik dan mencetak laporan.",
    features: [
      "Booking servis per sesi",
      "Keranjang dan pesanan sparepart",
      "Penugasan mekanik",
      "Chatbot untuk pertanyaan pelanggan",
    ],
    tech: ["Laravel", "Blade", "MySQL"],
    github: "https://github.com/DhaniKWP/wijayamotor",
    pictures: [{ name: "wijayamotor", alt: "Halaman depan situs bengkel Wijaya Motor dengan ajakan booking servis", widths: [800, 1600, 2400], width: 2400, height: 1175 }],
  },
  {
    id: "lelanginaja",
    title: "LelanginAja",
    year: "2025",
    context: "Proyek akhir Pemrograman Web",
    summary:
      "Situs lelang barang. Admin menyetujui peserta, tawaran baru harus lebih tinggi dari yang terakhir, dan pemenang mengunggah bukti transfer.",
    features: [],
    tech: ["CodeIgniter 4", "Tailwind CSS", "MySQL"],
    github: "https://github.com/DhaniKWP/LelanginAja",
    pictures: [{ name: "lelanginaja", alt: "Halaman depan LelanginAja, platform lelang barang online", widths: [800, 1600], width: 1600, height: 716 }],
  },
];

export const AWARD = {
  title: "Juara 3 Lomba Web Developer",
  issuer: "Gebyar Lomba Inovasi 2025, Global Institute",
  date: "18 Oktober sampai 22 November 2025",
  description: "Piagamnya diberikan kepada TI SE 24.",
  picture: {
    name: "juara3",
    alt: "Piagam penghargaan Juara 3 Lomba Web Developer untuk TI SE 24",
    widths: [800, 1600],
    width: 1600,
    height: 1131,
  } satisfies Picture,
};

export const CONTACT = {
  name: "Dhani Kusuma Wardana Putra",
  email: "dhanikusuma256@gmail.com",
  github: "https://github.com/DhaniKWP",
  linkedin: "https://www.linkedin.com/in/DhaniKWP",
};
