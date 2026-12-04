"use client";
import { useState } from "react";

export default function CopyLine({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="card flex items-start gap-3 p-4">
      <code className="min-w-0 flex-1 break-words text-sm leading-relaxed text-[var(--color-fg)]">{text}</code>
      <button
        type="button"
        className="btn btn-ghost shrink-0 text-xs"
        onClick={() => { navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }); }}
      >
        {done ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
