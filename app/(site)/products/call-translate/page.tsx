import Link from "next/link";
import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { CALL_TRANSLATE_PRICE as CT, TRANSLATE_LANGUAGES } from "@/lib/products";
import { CallDemoTabs } from "@/components/products/CallDemoTabs";

export const metadata: Metadata = {
  title: "Call Translate",
  alternates: { canonical: "/products/call-translate" },
  description:
    "Call Translate translates support calls live, both ways: the agent speaks their language, the customer speaks theirs, and each hears the other in their own language. More than 70 languages.",
};

const STEPS = [
  { t: "The agent speaks", d: "In their own language. The customer hears the agent's real voice for the first moment, so the call never goes silent." },
  { t: "It translates as they talk", d: "The translation comes back while the agent is still speaking, not after the sentence ends." },
  { t: "The original fades low", d: "As soon as the first translated word arrives, the agent's own voice drops by 16 dB and the translation takes over, in a voice chosen to match the speaker." },
  { t: "And the same the other way", d: "When the customer answers, the agent hears them in the agent's language, with the customer's own voice faded underneath." },
];

export default function CallTranslatePage() {
  return (
    <>
      <header className="border-b border-[var(--color-border)] py-16">
        <Container>
          <div className="flex flex-wrap items-center gap-3">
            <p className="mono-label">product</p>
            <span className="tag tag-neon">Live</span>
          </div>
          <h1 className="mt-5 max-w-3xl text-balance text-4xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-5xl">
            Every support agent speaks every customer&apos;s language.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--color-muted)]">
            Call Translate sits on the call between your agent and your customer and translates each of
            them, live, into the other&apos;s language. Your team keeps working in the language they
            know best, and customers are helped in theirs, in more than 70 languages.
          </p>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--color-muted)]">
            <span className="font-semibold text-[var(--color-fg)]">{CT.twoWay} per minute</span> for a normal two-way
            call ({CT.perDirection} per minute per direction), billed for call time; new accounts get $20 of credit,
            about {CT.creditMinutes} minutes. Connect it to Twilio, Telnyx, Plivo, Vonage, Exotel, Asterisk, FreeSWITCH or
            your own code with <Link href="/skills" className="link-u">/skills</Link>: hand that page to your AI coding
            agent. One-way translation on request.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/skills" className="btn btn-primary">Connect it to your phone system →</Link>
            <a href="#demo" className="btn btn-ghost">Watch a call</a>
          </div>
        </Container>
      </header>

      <Container className="py-16">
        <div id="demo" className="scroll-mt-24">
          <h2 className="text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">Hear a support call in your languages</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
            Pick the language your customers speak, then the one your agents speak. For each customer language we
            picked the agent languages support teams most often lack. Four lanes: what each person says, and what
            the other person hears. Watch the speaker&apos;s own voice fade when the translation starts. Turn the
            sound on.
          </p>
          <CallDemoTabs />
          <p className="mt-3 text-xs leading-relaxed text-[var(--color-dim)]">
            A simulated call. Every delay on screen is as measured. On all 53 calls the translated audio started
            1.4 to 1.8 s after the speaker did; the first word, which the badge counts, sometimes comes a moment later.
          </p>
        </div>
      </Container>

      <Container className="py-12">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">How a call works</h2>
            <p className="mt-4 max-w-sm leading-relaxed text-[var(--color-muted)]">
              Both directions at once, with no button to press and no waiting for a sentence to end.
            </p>
          </div>
          <ol className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
            {STEPS.map((s, i) => (
              <li key={s.t} className="grid grid-cols-[3rem_1fr] gap-4 py-5 sm:grid-cols-[3rem_13rem_1fr]">
                <span className="font-mono text-sm tabular-nums text-[var(--color-dim)]">0{i + 1}</span>
                <span className="font-semibold text-[var(--color-fg)]">{s.t}</span>
                <span className="col-start-2 text-sm leading-relaxed text-[var(--color-muted)] sm:col-start-3">{s.d}</span>
              </li>
            ))}
          </ol>
        </div>
      </Container>

      <Container className="py-12">
        <h2 className="text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">{TRANSLATE_LANGUAGES.length} languages</h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
          The speaker&apos;s language is detected
          automatically, so a customer can simply start talking. Any of these can be the agent&apos;s
          language or the customer&apos;s.
        </p>
        <ul className="mt-8 flex flex-wrap gap-2">
          {TRANSLATE_LANGUAGES.map((l) => (
            <li key={l} className="rounded-full border border-[var(--color-border-bright)] px-3 py-1.5 text-sm text-[var(--color-muted)]">{l}</li>
          ))}
        </ul>
      </Container>

      <Container className="py-12">
        <div className="card-neon p-10 text-center sm:p-14">
          <h2 className="text-balance text-3xl font-semibold tracking-tight text-[var(--color-fg)]">
            Hire for skill, not for language.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[var(--color-muted)]">
            Call Translate is live for every account at {CT.twoWay} per minute for a two-way call. Give{" "}
            <Link href="/skills" className="link-u">/skills</Link> to your coding agent to connect it, or tell us your
            phone system and we set it up with you.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/skills" className="btn btn-primary">Connect it →</Link>
            <Link href="/contact" className="btn btn-ghost">Talk to us</Link>
          </div>
        </div>
      </Container>
    </>
  );
}
