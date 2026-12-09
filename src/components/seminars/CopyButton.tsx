"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          setDone(false);
        }
      }}
      className="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-neuro-navy px-4 text-sm font-bold text-white"
    >
      {done ? "Copied" : label}
    </button>
  );
}
