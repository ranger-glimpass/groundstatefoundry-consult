"use client";

import { useEffect, useRef, useState } from "react";
import { solve } from "@/lib/pow";

const API = "https://api.groundstatefoundry.com";

type State =
  | { s: "nolink" }
  | { s: "checking" }
  | { s: "creating" }
  | { s: "agent" }
  | { s: "agent_done" }
  | { s: "key"; key: string; isNew: boolean; balance: string; locked?: string }
  | { s: "error"; code: string; msg: string };

const ERR: Record<string, string> = {
  bad_link: "This link has expired or was already used. Ask your agent to sign up again, or run the sign-up again, for a new link.",
  bad_check: "The browser check did not pass. Reload the page to try again.",
  too_many_from_network: "An account was already made from this network today. Try again tomorrow, or write to hello@groundstatefoundry.com.",
  too_many: "Too many sign-ups right now. Try again later, or write to hello@groundstatefoundry.com.",
  disabled: "This account is disabled. Write to hello@groundstatefoundry.com.",
};

async function api(path: string, body?: object) {
  const r = await fetch(API + path, body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {});
  return { status: r.status, j: await r.json().catch(() => ({})) };
}

function visible(): Promise<void> {
  // Link scanners that render pages in the background usually never become visible.
  if (document.visibilityState === "visible") return Promise.resolve();
  return new Promise((res) => {
    const f = () => { if (document.visibilityState === "visible") { document.removeEventListener("visibilitychange", f); res(); } };
    document.addEventListener("visibilitychange", f);
  });
}

export default function VerifySignup() {
  const [st, setSt] = useState<State>({ s: "checking" });
  const [ticked, setTicked] = useState(false);
  const [copied, setCopied] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const token = new URLSearchParams(window.location.search).get("t") || "";
    // keep the token out of the address bar, history and any later screenshot
    if (token) window.history.replaceState(null, "", window.location.pathname);
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) { setSt({ s: "nolink" }); return; }

    const showKey = (j: { api_key: string; new_account: boolean; account?: { balance_usd: string; locked_usd?: string } }) =>
      setSt({ s: "key", key: j.api_key, isNew: j.new_account, balance: j.account?.balance_usd || "", locked: j.account?.locked_usd });
    const fail = (j: { error?: string; message?: string }) =>
      setSt({ s: "error", code: j.error || "error", msg: ERR[j.error || ""] || j.message || "Something went wrong. Reload the page to try again." });

    (async () => {
      try {
        await visible();
        const t0 = performance.now();
        const ch = await api("/v1/signup/challenge");
        if (ch.status !== 200) return fail(ch.j);
        const check = await solve(ch.j);
        (window as unknown as { __powMs: number }).__powMs = Math.round(performance.now() - t0);
        setTicked(true);
        setSt({ s: "creating" });
        const r = await api("/v1/signup/confirm", { token, check });
        if (r.status !== 200) return fail(r.j);
        if (r.j.api_key) return showKey(r.j);
        // An agent is polling for the key: let it collect it; if it doesn't within ~20 s, show it here instead.
        setSt({ s: "agent" });
        for (let i = 0; i < 30; i++) {
          await new Promise((res) => setTimeout(res, 2000));
          const p = await api(`/v1/signup/${r.j.signup_id}?page=1`);
          if (p.j.api_key) return showKey(p.j);
          if (p.j.status === "delivered") return setSt({ s: "agent_done" });
          if (p.status !== 200) return fail(p.j);
        }
      } catch {
        setSt({ s: "error", code: "network", msg: "Could not reach our server. Check your connection and reload the page." });
      }
    })();
  }, []);

  const busy = st.s === "checking";
  return (
    <div className="card-neon max-w-xl rounded-2xl p-6 sm:p-8">
      {st.s !== "nolink" && (
        <div
          className="flex items-center gap-4 rounded-xl border border-[var(--color-border-bright)] bg-[var(--color-panel-2)] px-4 py-3.5"
          role="status"
          aria-live="polite"
        >
          <span
            aria-hidden
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
              ticked ? "border-[var(--color-neon)] bg-[var(--color-neon)]" : "border-[var(--color-muted)]"
            }`}
          >
            {ticked ? (
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="var(--color-accent-fg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            ) : busy ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--color-muted)] border-t-transparent" />
            ) : null}
          </span>
          <span className="text-sm text-[var(--color-fg)]">
            {ticked ? "You're human, thanks." : st.s === "error" ? "Check stopped." : "I'm not a robot: checking your browser…"}
          </span>
        </div>
      )}

      <div className="mt-6 text-[15px] leading-relaxed text-[var(--color-muted)]">
        {st.s === "nolink" && <p>Open this page from the link in your sign-up email.</p>}
        {st.s === "checking" && <p>This takes a second or two. Keep this tab open.</p>}
        {st.s === "creating" && <p>Creating your API key…</p>}
        {st.s === "agent" && <p>Your agent or script is collecting the key now. Keep this tab open a moment.</p>}
        {st.s === "agent_done" && (
          <p>
            <span className="text-[var(--color-fg)]">Done.</span> Your agent or script has your API key. You can close this tab and go back to
            it.
          </p>
        )}
        {st.s === "error" && <p className="text-[var(--color-fg)]">{st.msg}</p>}
        {st.s === "key" && (
          <div>
            <p className="text-[var(--color-fg)]">{st.isNew ? "Your account is ready." : "Here is your new API key; the old one no longer works."}</p>
            <p className="mt-2">
              This is shown once. Store it as <code>GSF_API_KEY</code> in your environment or secret store, never in code or chat.
            </p>
            <div className="mt-4 flex items-stretch gap-2">
              <code data-testid="api-key" className="min-w-0 flex-1 break-all rounded-lg bg-black/40 px-3 py-2.5 font-mono text-[13px] text-[var(--color-fg)]">
                {st.key}
              </code>
              <button
                className="btn btn-ghost shrink-0 rounded-lg px-3 text-sm"
                onClick={() => navigator.clipboard?.writeText(st.key).then(() => setCopied(true))}
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            {st.isNew && (
              <p className="mt-4 text-sm">
                Credit: ${st.balance} to use now
                {st.locked && st.locked !== "0.00" ? `, $${st.locked} more released day by day (all of it within a week)` : ""}. Next steps:{" "}
                <a className="link-u" href="/skills">groundstatefoundry.com/skills</a>.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
