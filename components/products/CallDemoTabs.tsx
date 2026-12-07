"use client";

import { useState } from "react";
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
      <div className="card mt-6 overflow-hidden p-0">
        <video
          key={agent.id}
          src={`${demos.base}${agent.id}.mp4`}
          poster={`${demos.base}${agent.id}.jpg`}
          controls
          playsInline
          preload="none"
          className="block aspect-video w-full bg-black"
        />
      </div>
      <p className="mt-3 text-sm text-[var(--color-muted)]">
        {agent.name}-speaking agent, {tab.name}-speaking customer.
      </p>
    </div>
  );
}
