"use client";

import { useRef, useState, type ReactNode } from "react";
import type { Picture } from "../../data";
import Shot from "./Shot";

type Props = {
  picture: Picture;
  title: string;
  className?: string;
  children: ReactNode;
};

export default function Zoom({ picture, title, className = "", children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const landscape = picture.width > picture.height;

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Perbesar gambar: ${title}`}
        className={`zoom ${className}`}
        onClick={() => {
          setOpen(true);
          dialog.current?.showModal();
        }}
      >
        {children}
      </button>

      <dialog
        ref={dialog}
        aria-label={title}
        className="lightbox"
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="lightbox-bar">
          <p>{title}</p>
          <button type="button" className="tombol tombol-kecil" onClick={() => dialog.current?.close()}>
            Tutup
          </button>
        </div>
        <div className="lightbox-view" tabIndex={0} role="group" aria-label="Gambar, bisa digeser">
          {open && (
            <Shot
              picture={picture}
              sizes={landscape ? "(min-width: 900px) 92vw, 860px" : "700px"}
              className={landscape ? "is-landscape" : "is-portrait"}
              priority
            />
          )}
        </div>
      </dialog>
    </>
  );
}
