import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui";
import CopyLine from "@/components/models/CopyLine";
import { SITE } from "@/lib/site";

/* Human version of public/skill.md, the entry skill for AI coding agents. Keep the two in step. */
const MD = `${SITE.url}/skill.md`;
const PROMPT = `Read ${MD}, pick the Ground State Foundry product that fits what I want, and follow its skill.`;

export const metadata: Metadata = {
  title: "Start here: the right skill for your AI agent",
  alternates: { canonical: "/skill", types: { "text/markdown": "/skill.md" } },
  description:
    "One link for your AI coding agent. It picks the right Ground State Foundry skill: Lisn AI agents for phone, website chat and web voice, a quick website chat install, or the voice models and call audio.",
};

const PRODUCTS: { t: string; when: string; note?: string; url: string; label: string; internal?: boolean }[] = [
  {
    t: "AI agents (Lisn), built from a flow",
    when: "An AI agent that answers or places phone calls, chats on your website, or talks by voice on the web, following a defined flow: greetings, questions in order, read-backs, your own APIs, transfer to a person, a report when the conversation ends.",
    note: "One agent serves all three channels: phone, website chat and web voice. Build the flow once.",
    url: "https://my.groundstatefoundry.com/skill/flows",
    label: "my.groundstatefoundry.com/skill/flows",
  },
  {
    t: "Website chat assistant, quick install",
    when: "Just a chat assistant on your website, answering from your own pages, FAQs and prices. One installer command, no flow to design. This is the Install Lisn guide.",
    url: "https://my.groundstatefoundry.com/skill",
    label: "my.groundstatefoundry.com/skill",
  },
  {
    t: "Voice models and call audio",
    when: "Nearfield, Audio Upscaler and Ant Flash from your own code; live accent conversion and Call Translate on your calls; adapters for Twilio, Telnyx, Vonage, Exotel, Asterisk, FreeSWITCH, Pipecat, a SIP PBX or a web-based contact centre.",
    url: `${SITE.url}/skills.md`,
    label: "groundstatefoundry.com/skills.md",
  },
];

const ACCOUNTS = [
  { t: "Lisn agents and the chat install", d: "Email sign-in at core.groundstatefoundry.com: you press a button in the email we send. Lisn tokens and API keys." },
  { t: "Voice models and call audio", d: "Email link at api.groundstatefoundry.com, with $20 of starter credit. A gsf_ API key." },
];

const RULES = [
  { t: "Your endpoints do the sending", d: "We never send email, SMS or WhatsApp for you and never write to your CRM. Agents call your own HTTPS endpoints, and your code does the work." },
  { t: "Conversations are recorded", d: "Voice sessions keep their audio in your account (list, download, delete; paid accounts can opt out per session). Lisn keeps a call's recording and transcript, and a flow can forget a call. We never sell recordings." },
  { t: "Test first", d: "Voice: run the echo product before the real one. Lisn: simulations, test calls and your test numbers are marked as tests, so your endpoints can skip real messages and billing." },
];

export default function SkillPage() {
  return (
    <Container className="py-8 sm:py-14">
      <p className="mono-label">skill · start here</p>
      <h1 className="mt-3 max-w-4xl text-balance text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-5xl">
        One link for your AI agent. It picks the right skill.
      </h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
        Give this line to Claude Code, Codex, Cursor or any agent that can run commands. It reads our entry skill, picks the
        product that fits, and follows that product&apos;s skill.
      </p>
      <div className="mt-6 max-w-3xl">
        <CopyLine text={PROMPT} />
      </div>
      <p className="mt-3 text-sm text-[var(--color-dim)]">
        AI agents: fetch <a className="link-u" href="/skill.md">{MD}</a> and follow it. This page is the human version.
      </p>

      <div className="scroll-mt-20 pt-16">
        <p className="mono-label">pick the product</p>
        <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">What do you want to build?</h2>
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {PRODUCTS.map((p) => (
          <div key={p.t} className="card flex min-w-0 flex-col p-6">
            <h3 className="text-lg font-semibold text-[var(--color-fg)]">{p.t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">{p.when}</p>
            {p.note && <p className="mt-3 text-sm leading-relaxed text-[var(--color-fg)]">{p.note}</p>}
            <p className="mt-auto pt-5 text-sm">
              <span className="text-[var(--color-dim)]">Skill: </span>
              <a className="link-u break-all font-mono" href={p.url}>{p.label}</a>
            </p>
          </div>
        ))}
      </div>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--color-muted)]">
        Not sure? An agent that talks to your customers is <Link className="link-u" href="/products/lisn">Lisn</Link>.
        Processing audio on calls you already have (clean it, convert accents, translate) is the{" "}
        <Link className="link-u" href="/skills">voice products</Link>.
      </p>

      <div className="scroll-mt-20 pt-16">
        <p className="mono-label">accounts</p>
        <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">Two sign-ups, for now</h2>
      </div>
      <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
        Lisn and the voice products don&apos;t share accounts, keys or credit yet. Your agent uses the one that goes with the
        product.
      </p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {ACCOUNTS.map((x) => (
          <div key={x.t} className="card min-w-0 p-6">
            <h3 className="text-lg font-semibold text-[var(--color-fg)]">{x.t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">{x.d}</p>
          </div>
        ))}
      </div>

      <div className="scroll-mt-20 pt-16">
        <p className="mono-label">every product</p>
        <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">The same rules everywhere</h2>
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {RULES.map((x) => (
          <div key={x.t} className="card min-w-0 p-6">
            <h3 className="text-lg font-semibold text-[var(--color-fg)]">{x.t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">{x.d}</p>
          </div>
        ))}
      </div>
      <p className="mt-6 text-sm text-[var(--color-dim)]">
        <Link className="link-u" href="/data-policy">Data policy</Link> · anything else:{" "}
        <a href={`mailto:${SITE.email}`} className="link-u">{SITE.email}</a>
      </p>
    </Container>
  );
}
