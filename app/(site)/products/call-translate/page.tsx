import Link from "next/link";
import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { TRANSLATE_LANGUAGES } from "@/lib/products";

export const metadata: Metadata = {
  title: "Call Translate",
  alternates: { canonical: "/products/call-translate" },
  description:
    "Call Translate translates support calls live, both ways: the agent speaks their language, the customer speaks theirs, and each hears the other in their own language. More than 70 languages, built on Google's Gemini Live Translate.",
};

const STEPS = [
  { t: "The agent speaks", d: "In their own language. The customer hears the agent's real voice for the first moment, so the call never goes silent." },
  { t: "Gemini translates as they talk", d: "The speech streams to Gemini Live Translate, which sends the translation back while the agent is still speaking, not after." },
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
            <span className="tag">Early access</span>
          </div>
          <h1 className="mt-5 max-w-3xl text-balance text-4xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-5xl">
            Every support agent speaks every customer&apos;s language.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--color-muted)]">
            Call Translate sits on the call between your agent and your customer and translates each of
            them, live, into the other&apos;s language. Your team keeps working in the language they
            know best, and customers are helped in theirs, in more than 70 languages.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/contact" className="btn btn-primary">Request early access →</Link>
            <a href="#demo" className="btn btn-ghost">Watch a call</a>
          </div>
        </Container>
      </header>

      <Container className="py-16">
        <div id="demo" className="scroll-mt-24">
          <h2 className="text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">A support call, English and Spanish</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
            Four lanes: what each person says, and what the other person hears. Watch the speaker&apos;s own
            voice fade when the translation starts. Turn the sound on.
          </p>
          <div className="card mt-8 overflow-hidden p-0">
            <video
              src="/products/call-translate/demo.mp4"
              poster="/products/call-translate/poster.jpg"
              controls
              playsInline
              preload="metadata"
              className="block aspect-video w-full bg-black"
            />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-[var(--color-dim)]">
            A simulated call: both voices are made with Gemini text-to-speech, and every line was streamed in real
            time through gemini-4-live-translate. The delays on screen are the ones we measured: the first translated
            word arrived 1.7 to 1.9 s after the speaker started, and once 3.3 s, when the model waited for the end of a
            short phrase.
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
          Every language Gemini Live Translate supports. The speaker&apos;s language is detected
          automatically, so a customer can simply start talking. Any of these can be the agent&apos;s
          language or the customer&apos;s.
        </p>
        <ul className="mt-8 flex flex-wrap gap-2">
          {TRANSLATE_LANGUAGES.map((l) => (
            <li key={l} className="rounded-full border border-[var(--color-border-bright)] px-3 py-1.5 text-sm text-[var(--color-muted)]">{l}</li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-[var(--color-dim)]">
          Built on Google&apos;s <span className="font-mono">gemini-4-live-translate</span> model: call audio is
          sent to Google&apos;s Gemini API to be translated.
        </p>
      </Container>

      <Container className="py-12">
        <div className="card-neon p-10 text-center sm:p-14">
          <h2 className="text-balance text-3xl font-semibold tracking-tight text-[var(--color-fg)]">
            Hire for skill, not for language.
          </h2>
          <p className="mx-auto mt-4 max-w-md text-[var(--color-muted)]">
            We are setting Call Translate up with a small group of support teams. Tell us your phone system
            and the languages your customers speak.
          </p>
          <Link href="/contact" className="btn btn-primary mt-8">Request early access →</Link>
        </div>
      </Container>
    </>
  );
}
