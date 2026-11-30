import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui";
import LiveStudio from "@/components/models/LiveStudio";

export const metadata: Metadata = {
  title: "Live demo",
  alternates: { canonical: "/models/live" },
  description: "Hear Ground State Foundry's voice models work in real time: accent conversion, phone audio upscaling and voice isolation, streamed live.",
};

export default function LivePage() {
  return (
    <Container className="py-8 sm:py-14">
      <p className="mono-label">models · live demo</p>
      <h1 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-5xl">
        Hear it work in real time.
      </h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
        Pick a model, then speak or play a sample. The audio streams to the model in small pieces and
        comes back as it is made, the way it would on a live call. You can see how far behind the speaker it runs.
      </p>
      <div className="mt-8">
        <LiveStudio />
      </div>
      <p className="mt-10 text-sm text-[var(--color-muted)]">
        <Link href="/models" className="link-u">All models →</Link>
        <span className="mx-3 text-[var(--color-dim)]">·</span>
        <Link href="/contact" className="link-u">Talk to us about licensing →</Link>
      </p>
    </Container>
  );
}
