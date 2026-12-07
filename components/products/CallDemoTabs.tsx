"use client";

import { useEffect, useRef, useState } from "react";
import demos from "@/lib/callDemos.json";

type Agent = { code: string; name: string; id: string };
type Tab = { code: string; name: string; agents: Agent[] };
const TABS = demos.tabs as Tab[];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      role="tab"
      aria-selected={on}
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
        on
          ? "border-[var(--color-neon)] text-[var(--color-fg)]"
          : "border-[var(--color-border-bright)] text-[var(--color-muted)] hover:text-[var(--color-fg)]"
      }`}
    >
      {children}
    </button>
  );
}

/**
 * Demo calls: pick the customer's language, then the agent's. Each customer language offers the agent languages
 * support teams most often lack for it. Videos stream from the media CDN, not the site.
 */
export function CallDemoTabs() {
  const [cu, setCu] = useState(TABS[0].code);
  const tab = TABS.find((t) => t.code === cu) ?? TABS[0];
  const [ag, setAg] = useState<Record<string, string>>({});
  const agent = tab.agents.find((a) => a.code === ag[tab.code]) ?? tab.agents[0];
  const vid = useRef<HTMLVideoElement>(null);
  const [st, setSt] = useState<"idle" | "loading" | "playing" | "paused" | "ended">("idle");
  useEffect(() => setSt("idle"), [agent.id]);
  const toggle = () => {
    const v = vid.current;
    if (!v) return;
    if (st === "playing" || st === "loading") {
      v.pause();
      return;
    }
    if (st === "ended") v.currentTime = 0;
    setSt("loading");
    v.play().catch(() => setSt("paused"));
  };
  const label = { idle: "Listen now", loading: "Starting…", playing: "Pause", paused: "Resume", ended: "Listen again" }[st];
  const on = st === "playing" || st === "loading";
  return (
    <div className="mt-8">
      <p className="mono-label">The customer speaks</p>
      <div role="tablist" aria-label="Customer's language" className="mt-3 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Chip key={t.code} on={t.code === tab.code} onClick={() => setCu(t.code)}>
            {t.name}
          </Chip>
        ))}
      </div>
      <p className="mono-label mt-6">The agent speaks</p>
      <div role="tablist" aria-label="Agent's language" className="mt-3 flex flex-wrap gap-2">
        {tab.agents.map((a) => (
          <Chip key={a.id} on={a.id === agent.id} onClick={() => setAg({ ...ag, [tab.code]: a.code })}>
            {a.name}
          </Chip>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button
          onClick={toggle}
          aria-pressed={on}
          className={`inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-sm font-medium transition-colors ${
            on
              ? "border border-[var(--color-neon)] text-[var(--color-fg)]"
              : "bg-[var(--color-neon)] text-black hover:opacity-90"
          }`}
        >
          {on ? (
            <span aria-hidden className="flex h-3.5 items-end gap-[2px]">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className="w-[3px] rounded-sm bg-current motion-safe:animate-pulse"
                  style={{ height: `${[60, 100, 45, 80][i]}%`, animationDelay: `${i * 150}ms` }}
                />
              ))}
            </span>
          ) : (
            <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
              <path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z" />
            </svg>
          )}
          {label}
        </button>
        <span className="text-sm text-[var(--color-muted)]">
          {agent.name}-speaking agent, {tab.name}-speaking customer
        </span>
      </div>
      <video
        ref={vid}
        key={agent.id}
        src={`${demos.base}${agent.id}.mp4`}
        poster={`${demos.base}${agent.id}.jpg`}
        playsInline
        preload="none"
        disablePictureInPicture
        controlsList="nodownload noplaybackrate noremoteplayback nofullscreen"
        onClick={toggle}
        onPlaying={() => setSt("playing")}
        onWaiting={() => setSt((s) => (s === "playing" ? "loading" : s))}
        onPause={() => setSt((s) => (s === "ended" ? s : "paused"))}
        onEnded={() => setSt("ended")}
        onContextMenu={(e) => e.preventDefault()}
        className="mt-4 block aspect-video w-full cursor-pointer select-none rounded-2xl"
      />
    </div>
  );
}
