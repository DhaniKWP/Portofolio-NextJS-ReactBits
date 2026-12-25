"use client";

import { useEffect, useState } from "react";

type Status = "idle" | "copied" | "failed";

const LABEL: Record<Status, string> = {
  idle: "Salin alamat email",
  copied: "Alamat email tersalin",
  failed: "Gagal menyalin, pilih teksnya manual",
};

export default function CopyEmail({ email }: { email: string }) {
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 3000);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <button
      type="button"
      className="tombol"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setStatus("copied");
        } catch {
          setStatus("failed");
        }
      }}
    >
      <span aria-live="polite">{LABEL[status]}</span>
    </button>
  );
}
