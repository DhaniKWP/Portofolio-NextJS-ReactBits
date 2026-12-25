<p align="center">
  <a href="https://portofolio-dkwp.vercel.app/">
    <img src="docs/banner.gif" width="832" height="344" alt="Dunia game pixel: karakter Dhani berjalan melewati NailSlap, SIRTRW, Wijaya Motor, dan LelanginAja sambil mengambil gem">
  </a>
</p>

# Portofolio DKWP

Portofolio saya berbentuk game sandbox 2D. Tiap bangunan berisi satu proyek, dan kalau halamannya digulir, Anda turun ke bawah tanah untuk membaca detailnya.

**[Main di portofolio-dkwp.vercel.app](https://portofolio-dkwp.vercel.app/)**

## Isi dunianya

| Bangunan | Tempat | Isinya |
| :-: | --- | --- |
| <img src="docs/nailslap.png" width="84" alt=""> | **NailSlap** | Sistem kelola studio nail art dengan kalkulator harga per jari. Laravel dan Livewire, repo privat. |
| <img src="docs/sirtrw.png" width="92" alt=""> | **[SIRTRW](https://github.com/DhaniKWP/SIRTRW)** | Portal layanan warga RT/RW: surat pengantar, aduan, kas, dan inventaris. Laravel. |
| <img src="docs/wijayamotor.png" width="100" alt=""> | **[Wijaya Motor](https://github.com/DhaniKWP/wijayamotor)** | Situs bengkel untuk booking servis dan pesanan sparepart. Laravel. |
| <img src="docs/lelanginaja.png" width="92" alt=""> | **[LelanginAja](https://github.com/DhaniKWP/LelanginAja)** | Situs lelang barang, proyek akhir Pemrograman Web. CodeIgniter 4. |
| <img src="docs/juara3.png" width="44" alt=""> | **Juara 3** | Lomba Web Developer, Gebyar Lomba Inovasi 2025, Global Institute. |
| <img src="docs/kontak.png" width="26" alt=""> | **Kontak** | Kotak surat untuk mengirim pesan ke saya. |

## Cara main

| Tombol | Gerakan |
| --- | --- |
| <kbd>A</kbd> <kbd>D</kbd> atau <kbd>←</kbd> <kbd>→</kbd> | Jalan |
| <kbd>Spasi</kbd>, <kbd>W</kbd>, atau <kbd>↑</kbd> | Lompat |
| <kbd>F</kbd> atau klik blok | Pukul, atau pasang blok yang sedang dipegang |
| <kbd>1</kbd> sampai <kbd>4</kbd> | Pilih tangan, tanah, kayu, atau batu |
| <kbd>E</kbd> atau klik bangunan | Masuk |

Di HP ada tombol sentuh di bagian bawah layar. Tombol **Peta** memindahkan karakter langsung ke tempat yang dipilih, dan **Cuaca** mengganti siang, hujan, dan malam.

Beberapa hal yang bisa dicoba:

- Pukul pohon yang berbuah gem.
- Gali sampai ketemu batu bergem biru.
- Klik ayamnya.
- Kunjungi keenam tempat, lalu tutup jendela terakhir.

<p align="center"><img src="docs/tanah.png" width="100%" alt=""></p>

## Di balik layar

Gamenya digambar di satu elemen `<canvas>` dengan TypeScript, tanpa game engine. Halamannya memakai Next.js 14 dan diekspor menjadi situs statis. Semua pixel art dibuat lewat skrip Python.

| Berkas | Isinya |
| --- | --- |
| [`app/data.ts`](app/data.ts) | Teks proyek, penghargaan, dan kontak |
| [`app/components/game/engine.ts`](app/components/game/engine.ts) | Fisika, blok, cuaca, dan gambar dunia |
| [`app/components/game/World.tsx`](app/components/game/World.tsx) | Tombol, hotbar, peta, dan jendela proyek |
| [`scripts/sprites.py`](scripts/sprites.py) | Karakter, bangunan, dan blok |
| [`scripts/readme_art.py`](scripts/readme_art.py) | Banner dan ikon di README ini |

## Menjalankan di komputer sendiri

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`. Perintah `npm run build` menghasilkan situs statis di folder `out/`.

Untuk mengubah pixel art, pasang Pillow (`pip install Pillow`), ubah `scripts/sprites.py`, lalu jalankan:

```bash
python3 scripts/sprites.py
```

## Pembuat

Dhani Kusuma Wardana Putra, full-stack developer dari Tangerang. Ada juga di [GitHub](https://github.com/DhaniKWP) dan [LinkedIn](https://www.linkedin.com/in/DhaniKWP).
