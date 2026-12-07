import type { Metadata } from "next";
import { Container } from "@/components/ui";
import ResearchLinks from "@/components/ResearchLinks";
import NearfieldDemo from "@/components/nearfield/NearfieldDemo";
import KrispRanking from "@/components/nearfield/KrispRanking";
import ChainDemo from "@/components/models/ChainDemo";
import Link from "next/link";
import { getAllResearch } from "@/lib/research";
import { NEARFIELD_REPO, NEARFIELD_RESEARCH, getProduct } from "@/lib/products";

export const metadata: Metadata = {
  title: "Nearfield",
  alternates: { canonical: "/models/nearfield" },
  description:
    "Nearfield is an open-source (Apache-2.0) real-time filter for voice agents and calls. It keeps the voice closest to the microphone and removes noise and background speakers, on one CPU thread. It scores ahead of Krisp and Sanas on Krisp's public benchmark of real calls. Try it live in your browser.",
};

const FIGURES = [
  { v: "4.99%", l: "word error rate on 265 real recordings with the best model. Krisp VI 2.5 scores 5.30%, no filter 23.21%" },
  { v: "48 ms", l: "added delay with the fast model, the default, which scores 5.08% and leaves almost no background words. The best model takes 80 ms" },
  { v: "0.2 s", l: "of one CPU thread per second of audio" },
  { v: "2.5 MB", l: "one ONNX model, about 628,000 weights, 16 kHz" },
];

// Share of the caller's words missing from the transcript (lower is better)
const WORDS_LOST: { s: string; cols: string[]; ref?: boolean; hi?: boolean }[] = [
  { s: "No filter", cols: ["2.3%", "3.1%", "17.9%", "41.4%", "38.4%"], ref: true },
  { s: "Version 1, gentle", cols: ["2.6%", "3.3%", "8.8%", "30.9%", "40.3%"] },
  { s: "Version 1, balanced", cols: ["2.4%", "2.8%", "12.5%", "31.3%", "51.2%"] },
  { s: "Version 2.0, 128 ms delay", cols: ["2.3%", "4.4%", "5.4%", "13.9%", "32.2%"] },
  { s: "Version 2.2 fast, 48 ms delay", cols: ["2.0%", "3.3%", "6.1%", "15.9%", "37.0%"] },
  { s: "Version 2.2 best, 80 ms delay", cols: ["1.8%", "3.5%", "5.4%", "13.6%", "30.9%"] },
  { s: "Version 2.3 fast, 48 ms delay", cols: ["2.0%", "3.3%", "6.8%", "19.7%", "35.9%"], hi: true },
  { s: "Version 2.3 best, 80 ms delay", cols: ["2.4%", "4.3%", "7.2%", "17.3%", "34.6%"], hi: true },
];
const WORDS_COLS = ["Clean", "Steady noise", "Quieter talker", "Equal talker", "Babble"];

const STEPS = [
  {
    t: "Turn the sound into frequencies",
    d: "The call is cut into short overlapping slices, one every 8 ms, and each slice is turned into its spectrum. The spectrum is grouped into 64 bands, finer at the low frequencies where voices differ most.",
  },
  {
    t: "Follow each voice",
    d: "A small recurrent network reads the bands. In each of its four blocks it reads across the frequencies of one slice to see what belongs together, then along time, forwards only, to follow each voice from one slice to the next.",
  },
  {
    t: "Keep the caller",
    d: "For every slice it writes a mask: how much of each frequency to keep, and how to shift it. Applying the mask leaves the caller. A light clean-up then steadies the volume and quietens the pauses between words.",
  },
];

const INSTALL = `pip install "nearfield @ git+https://github.com/Ground-State-Foundry/nearfield"`;
const PIPECAT = `from nearfield.pipecat import NearfieldFilter

transport = DailyTransport(
    room_url, token, "bot",
    DailyParams(
        audio_in_enabled=True,
        audio_in_filter=NearfieldFilter(),  # model="best" for the 80 ms model
    ),
)`;

function Code({ children, label }: { children: string; label: string }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mono-label mb-2">{label}</figcaption>
      <pre className="overflow-x-auto rounded-xl border border-[var(--color-border-bright)] bg-[#070807] p-4 font-mono text-[13px] leading-relaxed text-[var(--color-fg)]">
        <code>{children}</code>
      </pre>
    </figure>
  );
}

export default function NearfieldPage() {
  const p = getProduct("nearfield")!;
  const have = new Set(getAllResearch().map((r) => r.slug));
  const research = NEARFIELD_RESEARCH.filter((s) => have.has(s));

  return (
    <>
      <header className="border-b border-[var(--color-border)] py-16">
        <Container>
          <div className="flex flex-wrap items-center gap-3">
            <p className="mono-label">model · audio essentials</p>
            <span className="tag">{p.status}</span>
          </div>
          <h1 className="mt-5 max-w-3xl text-balance text-4xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-5xl">
            Nearfield keeps the caller&apos;s voice and removes everything else.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--color-muted)]">
            A real-time filter for voice agents and phone calls. It keeps the voice closest to the
            microphone and removes the noise and the other people talking in the room, as the call
            happens, on one CPU thread. Try it below on your own voice: it runs in this browser tab.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#demo" className="btn btn-primary">Try it below ↓</a>
            <a href={NEARFIELD_REPO} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">View on GitHub ↗</a>
            <a href="https://discord.gg/3qNEk2cF9g" target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Join the Discord ↗</a>
          </div>
        </Container>
      </header>

      <section id="benchmark" className="scroll-mt-20 border-b border-[var(--color-border)]">
        <Container className="py-12">
          <p className="mono-label">benchmark · real recordings</p>
          <h2 className="mt-3 max-w-3xl text-balance text-2xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-3xl">
            Nearfield beats Krisp and Sanas on Krisp&apos;s own benchmark.
          </h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
            Krisp published 265 real recordings of people on headsets, call-centre floors and phones,
            with someone else talking in the room. Each filter cleans them, a speech recogniser
            transcribes the result, and the transcript is checked against what the caller said. Both
            Nearfield models make fewer word errors than Krisp and Sanas, and let fewer of the
            background voice&apos;s words through. Nearfield is 2.5 MB and its weights are open.
          </p>
          <div className="mt-8">
            <KrispRanking />
          </div>
        </Container>
      </section>

      <section id="demo" className="scroll-mt-20">
        <Container className="py-12">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-3xl">Hear it on your own audio</h2>
            <p className="mono-label">Nearfield v2.3.1 · runs in your browser</p>
          </div>
          <p className="mb-6 max-w-2xl leading-relaxed text-[var(--color-muted)]">
            Run the example call at one of five background levels, from quiet room noise up to a room
            full of people talking. Or record from your mic with a TV or a podcast playing behind you,
            or open a recording. The original and cleaned waveforms build up together, 8 ms at a time,
            the way a live call would be processed. Then play either one and compare.
          </p>
          <NearfieldDemo />
        </Container>
      </section>

      <section id="with-upscaler" className="scroll-mt-20 border-t border-[var(--color-border)]">
        <Container className="py-12">
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-3xl">Add the upscaler</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
            Nearfield works at 16 kHz, so everything above 8 kHz is gone. Our{" "}
            <Link href="/models/audio-upscaler" className="link-u">Audio Upscaler</Link> can rebuild it
            after cleaning, for 48 kHz output. Two stretches of the example call, rendered both ways.
          </p>
          <div className="mt-8">
            <ChainDemo
              base="/models/nearfield"
              samples={[{ id: "s1", label: "Loud room noise" }, { id: "s2", label: "Someone talking, as loud" }]}
              options={[
                { key: "nf", label: "Nearfield", choices: [{ v: "1", label: "On", tag: ", cleaned by Nearfield" }, { v: "0", label: "Off" }] },
                { key: "up", label: "Upscale", choices: [{ v: "1", label: "On, 48 kHz", tag: ", upscaled to 48 kHz" }, { v: "0", label: "Off, 16 kHz" }] },
              ]}
              inputLabel="Example call, as recorded"
              resultLabel="Example call"
            />
          </div>
        </Container>
      </section>

      <Container className="py-12">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <h2 className="text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">The wrong person keeps getting answered</h2>
          <div className="max-w-2xl space-y-4 text-lg leading-relaxed text-[var(--color-muted)]">
            <p>
              Someone calls a voice agent from a café. Behind them a TV is on, and two people at the
              next table are arguing about a football match.
            </p>
            <p>
              The agent hears all of it. It answers the TV. It treats a stranger&apos;s sentence as the
              caller&apos;s next turn. It waits for a pause that never comes, because somebody in the
              room is always talking. The caller says &ldquo;no, I didn&apos;t say that&rdquo; and the
              call falls apart.
            </p>
            <p>
              Noise suppression doesn&apos;t fix this. It was built to remove things that aren&apos;t
              speech, and the TV and the next table <em>are</em> speech. What the agent needs is
              something that knows which voice is the caller: the one right up against the
              microphone. Nearfield is that filter.
            </p>
          </div>
        </div>
      </Container>

      <Container className="py-12">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius,1rem)] border border-[var(--color-border)] bg-[var(--color-border)] lg:grid-cols-4">
          {FIGURES.map((f) => (
            <div key={f.v} className="bg-[var(--color-panel)] p-5 sm:p-7">
              <dt className="sr-only">{f.l}</dt>
              <dd>
                <span className="block text-2xl font-semibold tabular-nums text-[var(--color-fg)] sm:text-3xl">{f.v}</span>
                <span className="mt-2 block text-sm leading-snug text-[var(--color-muted)]">{f.l}</span>
              </dd>
            </div>
          ))}
        </dl>
      </Container>

      <Container className="py-12">
        <h2 className="text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">How it works</h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
          The first version asked, for each frequency band, whether it belonged to the caller or the
          room, and turned bands up or down. That fails when another person is talking, because two
          voices share the same bands. Version 2 is a new model, trained from scratch by us, that
          separates the voices instead.
        </p>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.t} className="card flex flex-col p-7">
              <span className="font-mono text-sm tabular-nums text-[var(--color-dim)]">0{i + 1}</span>
              <h3 className="mt-3 text-lg font-semibold text-[var(--color-fg)]">{s.t}</h3>
              <p className="mt-3 leading-relaxed text-[var(--color-muted)]">{s.d}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-2xl leading-relaxed text-[var(--color-muted)]">
          The whole thing is one 2.5 MB ONNX model with about 628,000 weights, and it comes with two
          sets of weights. The fast one waits 16 ms before it commits to a slice, so the cleaned audio
          arrives 48 ms after the original. The best one waits 48 ms, arrives 80 ms after, and lets
          about half as many background words through. Fast is the default and one setting
          switches to best. Either takes about 0.2 seconds of one CPU thread per second of audio. It works at 16 kHz; phone lines
          and wideband calls are resampled in and out. The weights are open. The training code is not.
        </p>
      </Container>

      <Container className="py-12">
        <h2 className="text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">What changed in version 2.3</h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
          Earlier versions decided who the caller was by how close they sounded. That was a hidden
          cutoff. A caller on a car&apos;s hands-free or a speakerphone sounded far away, and the model
          muted them. On the benchmark above, version 2.2 scored 7.83%, almost all of it from a few
          callers who were silenced entirely.
        </p>
        <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
          Version 2.3 is the same network retrained with a different rule: the caller is the nearest
          voice heard so far in the call, however far away that is. It was also trained on
          minute-long calls with long pauses, on quiet callers, and on audio that a phone or headset
          has already processed.
        </p>
        <h2 className="mt-14 text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">Simulated calls</h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
          Before the real recordings, we measured on calls we built ourselves. We mixed callers with a
          background talker, babble or steady noise, cleaned the result, and gave it to a speech
          recogniser. Version 2.3 scores worse than 2.2 on this test. In these clips the background
          voice is already talking when the caller starts, and version 2.3 keeps that voice until the
          caller&apos;s first word, so it loses more opening words. The real recordings, where it is
          well ahead, are the better guide to a live call.
        </p>
        <p className="mono-label mt-8">Share of the caller&apos;s words missing from the transcript (lower is better)</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--color-border-bright)]">
                <th className="mono-label py-3 pr-4 font-normal">Setting</th>
                {WORDS_COLS.map((c) => (
                  <th key={c} className="mono-label py-3 pr-4 text-right font-normal">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {WORDS_LOST.map((r) => (
                <tr key={r.s} className={r.ref ? "text-[var(--color-muted)]" : r.hi ? "font-semibold text-[var(--color-fg)]" : "text-[var(--color-fg)]"}>
                  <td className="py-3.5 pr-4">{r.s}</td>
                  {r.cols.map((v, i) => (
                    <td key={i} className="py-3.5 pr-4 text-right font-mono tabular-nums">{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="card p-7">
            <p className="mono-label">How it was measured</p>
            <p className="mt-3 leading-relaxed text-[var(--color-muted)]">
              40 callers per condition reading English sentences, mixed with a background talker,
              babble or steady noise, sent through an 8 kHz phone line and transcribed by Whisper
              large-v3-turbo. Gaps under about 5 points are within noise. The no-filter and
              version 1 rows are the ones published with v1.1.0; the version 2 rows were scored later
              on the same clips with the same recogniser.
            </p>
          </div>
          <div className="card p-7">
            <p className="mono-label">What else we measured</p>
            <p className="mt-3 leading-relaxed text-[var(--color-muted)]">
              When only one background voice is talking and no caller has spoken yet, version 2.3 keeps
              it: it is the nearest voice so far. Babble with no caller is turned down only a little, and
              a third to a half of those clips still produce a transcript. Version 2.2 silenced
              both. On version 2.2, while the caller talks, an
              equally loud background voice comes out about 16 dB quieter and the caller about 4 dB
              quieter, measured on the model output before the clean-up stage.
            </p>
          </div>
        </div>
      </Container>

      <Container className="py-12">
        <h2 className="text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">Limits</h2>
        <ul className="mt-8 grid gap-5 md:grid-cols-2">
          <li className="card p-7 leading-relaxed text-[var(--color-muted)]">
            <span className="block font-semibold text-[var(--color-fg)]">Babble is still hard.</span>
            <span className="mt-2 block">
              With a whole room talking at the caller&apos;s level, about 35 in 100 of the
              caller&apos;s words are still lost. No filter loses 38. A room of babble with no caller
              yet is no longer silenced.
            </span>
          </li>
          <li className="card p-7 leading-relaxed text-[var(--color-muted)]">
            <span className="block font-semibold text-[var(--color-fg)]">A voice before the caller gets through.</span>
            <span className="mt-2 block">
              If a TV or a colleague is audible before the caller&apos;s first word, you will hear
              them until the caller starts. The model cannot know a closer voice is coming. Version
              2.2 silenced them, and silenced some real callers too.
            </span>
          </li>
          <li className="card p-7 leading-relaxed text-[var(--color-muted)]">
            <span className="block font-semibold text-[var(--color-fg)]">One real benchmark.</span>
            <span className="mt-2 block">
              The real-recording figures come from a single public set, and this version was tuned
              against it. Other rooms and lines will differ, which is why the demo above runs on
              your own audio.
            </span>
          </li>
        </ul>
      </Container>

      <Container className="py-12">
        <h2 className="text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">Use it</h2>
        <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
          Nearfield is a Python package. The 2.5 MB model ships inside it, so nothing is downloaded
          at run time. In a Pipecat voice agent it drops in as the transport&apos;s input filter.
        </p>
        <div className="mt-8 grid gap-6">
          <Code label="Install">{INSTALL}</Code>
          <Code label="Pipecat">{PIPECAT}</Code>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href={NEARFIELD_REPO} target="_blank" rel="noopener noreferrer" className="btn btn-primary">View on GitHub ↗</a>
          <a href={`${NEARFIELD_REPO}/releases/tag/v2.3.1`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">Release v2.3.1 ↗</a>
        </div>
      </Container>

      {research.length > 0 && (
        <Container className="py-12">
          <h2 className="text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">Where it started</h2>
          <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
            This piece covers the first version and the problem it set out to solve.
          </p>
          <div className="mt-8">
            <ResearchLinks slugs={research} />
          </div>
        </Container>
      )}

      <Container className="py-12 pb-20">
        <div className="card p-8 sm:p-10">
          <p className="mono-label">Credits and licence</p>
          <p className="mt-4 max-w-3xl leading-relaxed text-[var(--color-muted)]">
            Nearfield is released by Ground State Foundry under the Apache-2.0 licence, code and
            weights. Version 2 is our own model, trained from scratch. The browser demo runs on{" "}
            <a href="https://onnxruntime.ai" target="_blank" rel="noopener noreferrer" className="link-u">ONNX Runtime Web</a>.
          </p>
        </div>
      </Container>
    </>
  );
}
