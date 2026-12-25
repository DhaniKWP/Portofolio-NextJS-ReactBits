import type { Metadata, Viewport } from "next";
import { Jersey_15, Nunito } from "next/font/google";
import "./globals.css";

// Jersey 15 menyatu dengan pixel art dan angkanya tetap jelas, Nunito yang membulat dipakai untuk teks panjang supaya tetap enak dibaca.
const pixel = Jersey_15({ weight: "400", subsets: ["latin"], variable: "--font-pixel", display: "swap" });
const teks = Nunito({ subsets: ["latin"], variable: "--font-teks", display: "swap" });

export const metadata: Metadata = {
  title: "Dhani Kusuma Wardana Putra, Full-Stack Developer di Tangerang",
  description:
    "Portofolio Dhani Kusuma Wardana Putra berbentuk game 2D kecil. Isinya NailSlap, SIRTRW, Wijaya Motor, dan LelanginAja.",
};

export const viewport: Viewport = {
  themeColor: "#3a2216",
  colorScheme: "light",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" id="atas" className={`${pixel.variable} ${teks.variable}`}>
      <body>{children}</body>
    </html>
  );
}
