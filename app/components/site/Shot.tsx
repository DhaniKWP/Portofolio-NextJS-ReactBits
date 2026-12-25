import type { Picture } from "../../data";

const src = (p: Picture, w: number) => `/assets/web/${p.name}-${w}.webp`;

type Props = {
  picture: Picture;
  sizes: string;
  className?: string;
  priority?: boolean;
  /** Kosongkan alt saat teks di sekitarnya sudah menjelaskan gambar */
  decorative?: boolean;
};

export default function Shot({ picture, sizes, className, priority, decorative }: Props) {
  return (
    // Gambar sudah dikompres dan dibuat dalam beberapa ukuran, jadi next/image tidak diperlukan di ekspor statis.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src(picture, picture.widths[0])}
      srcSet={picture.widths.map((w) => `${src(picture, w)} ${w}w`).join(", ")}
      sizes={sizes}
      width={picture.width}
      height={picture.height}
      alt={decorative ? "" : picture.alt}
      loading={priority ? "eager" : "lazy"}
      {...(priority ? { fetchPriority: "high" as const } : {})}
      decoding="async"
      className={className}
    />
  );
}
