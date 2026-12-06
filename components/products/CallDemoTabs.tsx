"use client";

import { useState } from "react";

const CALLS = [
  { id: "es", label: "English – Spanish" },
  { id: "pt-BR", label: "English – Portuguese" },
  { id: "ar", label: "English – Arabic" },
  { id: "hi-ar", label: "Hindi – Arabic" },
  { id: "kn-ar", label: "Kannada – Arabic" },
];

/** The demo call videos, one per language pair, behind tabs. */
export function CallDemoTabs() {
  const [cur, setCur] = useState(CALLS[0].id);
  return (
    <div className="mt-8">
      <div role="tablist" aria-label="Language pair" className="flex flex-wrap gap-2">
        {CALLS.map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={cur === c.id}
            onClick={() => setCur(c.id)}
            className={`rounded-full border px-4 py-2 text-sm transition-colors ${
              cur === c.id
                ? "border-[var(--color-neon)] text-[var(--color-fg)]"
                : "border-[var(--color-border-bright)] text-[var(--color-muted)] hover:text-[var(--color-fg)]"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>
      <div className="card mt-4 overflow-hidden p-0">
        <video
          key={cur}
          src={`/products/call-translate/${cur}.mp4`}
          poster={`/products/call-translate/${cur}.jpg`}
          controls
          playsInline
          preload="metadata"
          className="block aspect-video w-full bg-black"
        />
      </div>
    </div>
  );
}
