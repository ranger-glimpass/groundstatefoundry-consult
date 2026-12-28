import Link from "next/link";
import type { Metadata } from "next";
import { Container, PageHeader } from "@/components/ui";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Data policy",
  alternates: { canonical: "/data-policy" },
  description:
    "What Ground State Foundry stores when you use our models and products, how long we keep it, how to download or delete it, and what we never do with it.",
};

const UPDATED = "28 December 2026";

const SECTIONS: { h: string; p: React.ReactNode[] }[] = [
  {
    h: "What we record",
    p: [
      <>Every session that runs through our models and products is recorded: the audio you send us, as we receive it, and the audio we send back. This covers the model API (Nearfield, Audio Upscaler, Ant Flash), call sessions (accent conversion, Call Translate, Lisn on calls) and the live demo on this website.</>,
      <>With each recording we keep a short record of the session: when it started, how long it ran, which model or product and options were used, and how it ended. We also keep account details (your email address and company domain), usage and billing records, and service logs.</>,
    ],
  },
  {
    h: "Why",
    p: [
      <>To run and bill the service, to look into problems you report, to measure quality, and to make our models and products better.</>,
    ],
  },
  {
    h: "What we never do",
    p: [
      <>We do not sell your data, and we do not share it with anyone for their own use.</>,
      <>We may use recordings to train and improve our models, only in anonymised form: separated from your account, email address and any other details that identify you or your company. A model trained on data does not contain the recordings themselves.</>,
    ],
  },
  {
    h: "Your recordings: download and delete",
    p: [
      <>With an API key you can list your recordings, download each file, and delete any of them, or all of them at once:</>,
      <pre key="api" className="overflow-x-auto rounded-lg border border-[var(--color-border)] bg-black/40 p-4 text-xs leading-relaxed text-[var(--color-fg)]">{`GET    https://api.groundstatefoundry.com/v1/recordings
GET    https://api.groundstatefoundry.com/v1/recordings/{id}     download links, valid 1 hour
DELETE https://api.groundstatefoundry.com/v1/recordings/{id}
DELETE https://api.groundstatefoundry.com/v1/recordings          body {"all": true}`}</pre>,
      <>A deleted recording disappears from the API at once and is erased for good within 30 days. During those 30 days it is kept only so a mistaken deletion can be undone on request; it is not used for anything else. Anonymised data taken for training before the deletion is not affected, because it no longer belongs to any account. The full reference is in our <Link href="/skills" className="text-[var(--color-fg)] underline underline-offset-4">developer docs</Link>.</>,
      <>Sessions on free credit are always recorded, and the option <code className="text-[var(--color-fg)]">&quot;store&quot;: false</code> has no effect on them. Turning recording off is a paid feature: once you have bought credit, start a session with <code className="text-[var(--color-fg)]">&quot;store&quot;: false</code> and nothing from it is stored.</>,
    ],
  },
  {
    h: "How long we keep it",
    p: [
      <>Your recordings: until you delete them or close your account. When an account is closed, its recordings are erased within 30 days.</>,
      <>Recordings from the website demo, which has no account: up to 12 months, then erased automatically. To have a demo session removed sooner, email us with roughly when you used it.</>,
      <>Billing records: as long as the law requires.</>,
    ],
  },
  {
    h: "Where and how it is kept",
    p: [
      <>In private cloud storage in Mumbai, India, encrypted at rest and in transit. It is never public. Only our own systems and the people who run the service can reach it, and a download link we give you expires after an hour.</>,
    ],
  },
  {
    h: "Calls with other people",
    p: [
      <>If you use our products on calls with your customers, you are responsible for telling them the call is processed and recorded, and for getting any consent the law where you operate requires. For any call you must not record, use a paid account with <code className="text-[var(--color-fg)]">&quot;store&quot;: false</code>; do not use free credit.</>,
    ],
  },
  {
    h: "Questions and requests",
    p: [
      <>Email <a href={`mailto:${SITE.email}`} className="text-[var(--color-fg)] underline underline-offset-4">{SITE.email}</a> for a copy of what we hold about you, to correct it, to have it erased, or with any question about this policy. {SITE.legalName}, {SITE.address.line1}, {SITE.address.line2}, {SITE.address.city}.</>,
      <>If this policy changes, we update this page and the date below; for a change that matters, we also email account holders first.</>,
    ],
  },
];

export default function DataPolicyPage() {
  return (
    <>
      <PageHeader eyebrow="data policy" title="Your data" subtitle="What we keep, why, for how long, and how you download or delete it." />
      <Container className="py-16">
        <div className="mx-auto max-w-2xl space-y-12">
          {SECTIONS.map((s) => (
            <section key={s.h}>
              <h2 className="text-xl font-semibold text-[var(--color-fg)]">{s.h}</h2>
              {s.p.map((x, i) =>
                typeof x === "object" && x && (x as React.ReactElement).type === "pre" ? (
                  <div key={i} className="mt-4">{x}</div>
                ) : (
                  <p key={i} className="mt-4 leading-relaxed text-[var(--color-muted)]">{x}</p>
                ),
              )}
            </section>
          ))}
          <p className="text-sm text-[var(--color-dim)]">Last updated {UPDATED}.</p>
        </div>
      </Container>
    </>
  );
}
