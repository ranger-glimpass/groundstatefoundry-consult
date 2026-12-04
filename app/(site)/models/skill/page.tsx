import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Container } from "@/components/ui";
import CopyLine from "./CopyLine";

export const metadata: Metadata = {
  title: "Model API skill",
  alternates: { canonical: "/models/skill" },
  description:
    "Use Ground State Foundry's real-time voice models from your AI agent or terminal: sign up by email, get an API key with $100 of credit, and stream audio to Ant Flash, the Audio Upscaler or Nearfield.",
};

export default function SkillPage() {
  const raw = fs.readFileSync(path.join(process.cwd(), "public", "models", "skill", "SKILL.md"), "utf8");
  const body = raw.replace(/^---[\s\S]*?---\s*/, "").replace(/^# .*\n+/, "");
  const prompt = "Read https://groundstatefoundry.com/models/skill.md and set me up with Ground State Foundry's voice models.";
  return (
    <Container className="py-8 sm:py-14">
      <p className="mono-label">models · api</p>
      <h1 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-5xl">
        Give this page to your AI agent.
      </h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
        Everything here works from a terminal: sign up with your email, get a key with $100 of credit for 90 days,
        and stream audio to our models live. Paste this to Claude Code, Codex, Cursor or any agent that can run commands:
      </p>
      <div className="mt-6 max-w-3xl">
        <CopyLine text={prompt} />
      </div>
      <p className="mt-3 text-sm text-[var(--color-dim)]">
        The same instructions as a file: <a className="link-u" href="/models/skill.md">/models/skill.md</a> · client script:{" "}
        <a className="link-u" href="/models/skill/gsf_stream.py">gsf_stream.py</a>
      </p>
      <div className="article mt-10 max-w-3xl">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
      </div>
      <p className="mt-12 text-sm text-[var(--color-muted)]">
        <Link href="/models/live" className="link-u">Hear the models live →</Link>
        <span className="mx-3 text-[var(--color-dim)]">·</span>
        <Link href="/models" className="link-u">All models →</Link>
      </p>
    </Container>
  );
}
