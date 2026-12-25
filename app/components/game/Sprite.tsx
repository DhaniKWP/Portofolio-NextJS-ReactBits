import { ATLAS, type SpriteName } from "./atlas";

const SHEET = { w: 512, h: 272 };

/** Potongan atlas sebagai hiasan di luar canvas. */
export default function Sprite({ name, scale = 3, className = "" }: { name: SpriteName; scale?: number; className?: string }) {
  const [x, y, w, h] = ATLAS[name];
  return (
    <span
      aria-hidden="true"
      className={`sprite ${className}`}
      style={{
        width: w * scale,
        height: h * scale,
        backgroundPosition: `${-x * scale}px ${-y * scale}px`,
        backgroundSize: `${SHEET.w * scale}px ${SHEET.h * scale}px`,
      }}
    />
  );
}
