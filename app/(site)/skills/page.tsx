import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui";
import CopyLine from "@/components/models/CopyLine";
import { API_PRICES, CALL_TRANSLATE_PRICE as CT, LISN_WIDGET_SRC } from "@/lib/products";
import { SITE } from "@/lib/site";

/* The host for the early-access parts (v2 sessions, adapters, SIP extension, browser extension).
   Keep this page consistent with public/skills.md (source: gsf-api skill/SKILL.md, skill/publish.py). */
const EDGE = "edge.groundstatefoundry.com";
const PROMPT =
  "Read https://groundstatefoundry.com/skills.md and connect Ground State Foundry's voice products to my phone system.";

export const metadata: Metadata = {
  title: "Skills: connect our voice products to any phone system",
  alternates: { canonical: "/skills" },
  description:
    "Give this page to your AI coding agent. Connect Nearfield, Ant Flash, Audio Upscaler, live accent conversion, Call Translate and Lisn to Twilio, Telnyx, Plivo, Vonage, Exotel, Asterisk, FreeSWITCH, Pipecat, any SIP PBX or a web-based contact centre.",
};

type Status = "live" | "early" | "request";

function Badge({ s, label }: { s: Status; label?: string }) {
  if (s === "live")
    return (
      <span className="tag tag-neon whitespace-nowrap">
        <span className="mr-1.5 inline-block h-[6px] w-[6px] rounded-full bg-[var(--color-neon)]" />
        {label ?? "Live"}
      </span>
    );
  if (s === "request") return <span className="tag tag-magenta whitespace-nowrap">{label ?? "On request"}</span>;
  return <span className="tag tag-cyan whitespace-nowrap">{label ?? "Early access"}</span>;
}

function Code({ children }: { children: string }) {
  return (
    <pre className="mt-3 max-w-full overflow-x-auto rounded-lg border border-[var(--color-border-bright)] bg-[var(--color-panel-2)] p-4 font-mono text-[12.5px] leading-relaxed text-[var(--color-fg)]">
      <code>{children}</code>
    </pre>
  );
}

function H2({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div id={id} className="scroll-mt-20 pt-20">
      <p className="mono-label">{label}</p>
      <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-4xl">{children}</h2>
    </div>
  );
}

const INSTALL = [
  { t: "Any agent, with skills.sh", d: "Claude Code, Codex, Cursor, Gemini CLI, Copilot, OpenCode and others. Needs Node 20 or later.", c: "npx skills add Ground-State-Foundry/voice-skill" },
  { t: "Claude Code plugin", d: "From our plugin marketplace.", c: "/plugin marketplace add Ground-State-Foundry/voice-skill\n/plugin install voice-models@ground-state-foundry" },
  { t: "Gemini CLI extension", d: "Installs the skill and our docs server.", c: "gemini extensions install https://github.com/Ground-State-Foundry/voice-skill" },
  { t: "MCP server", d: "Read-only docs for any MCP client: this guide, live models and prices, the client scripts. Streamable HTTP, no auth.", c: "claude mcp add --transport http ground-state-foundry \\\n  https://api.groundstatefoundry.com/mcp" },
];

const MODELS: { name: string; id: string; href: string; does: string; opts: string }[] = [
  { name: "Nearfield", id: "nearfield", href: "/models/nearfield", does: "Keeps only the voice nearest the microphone. Noise and other people talking nearby are removed before anyone hears them.", opts: "none" },
  { name: "Ant Flash US", id: "antflash-us", href: "/models/ant-flash", does: "Changes an Indian English accent to American English, live, in the speaker's own voice.", opts: "nf (Nearfield first), up (48 kHz output)" },
  { name: "Ant Flash Arabic", id: "antflash-ar", href: "/models/ant-flash", does: "Changes an Indian English accent to Arabic-accented English, live, in the speaker's own voice.", opts: "nf (Nearfield first), up (48 kHz output)" },
  { name: "Audio Upscaler", id: "upscaler", href: "/models/audio-upscaler", does: "Rebuilds phone-band speech (8 or 16 kHz) as full-band 48 kHz audio, without changing the voice or the words.", opts: "nf (Nearfield first)" },
];

const CALL_PRODUCTS: { name: string; id: string; href?: string; s: Status; badge?: string; does: string; hears: string; opts: string }[] = [
  {
    name: "Call Translate",
    id: "translate",
    href: "/products/call-translate",
    s: "live",
    does: "Agent and customer each speak their own language, in more than 70 languages.",
    hears: "Each side hears the other's own voice, turned down, under the translation into their language.",
    opts: `nf (default on), original: duck | mute | full, duck_db (default -16). ${CT.twoWay} / min for a two-way call`,
  },
  {
    name: "Live accent conversion",
    id: "accent",
    href: "/models/ant-flash",
    s: "live",
    does: "The agent's accent changes as they speak, in their own voice (American or Arabic-accented English).",
    hears: "The customer hears the agent through Ant Flash. The agent hears the customer as is.",
    opts: "voice: us | ar, nf (default on, included), up (48 kHz sessions only, +$0.002). $0.009 / min",
  },
];

const ROUTES: { n: string; t: string; s: Status; d: string; for: string; tested: string }[] = [
  {
    n: "01",
    t: "WebSocket (wss)",
    s: "live",
    d: "Our session protocol, plus adapters that speak each platform's own media-stream protocol. Point the platform's stream at us; no code on your side.",
    for: "Twilio, Telnyx, Plivo, Vonage, Exotel, Asterisk (WebSocket channel), FreeSWITCH, Pipecat, your own code. Asterisk AudioSocket: on request.",
    tested: "In our lab: real Asterisk, FreeSWITCH and Pipecat; Twilio, Telnyx, Plivo, Vonage and Exotel against simulators of their documented protocols.",
  },
  {
    n: "02",
    t: "SIP extension",
    s: "request",
    d: "We register on your PBX as an extension, like a desk phone. Route a number or a queue to it. We answer (Lisn), or sit in the middle of the call: queue → our extension → we dial the agent.",
    for: "Any PBX that registers SIP extensions, with no dialplan or code changes. Set up with us: email to ask.",
    tested: "In our lab, on a real Asterisk 22 PBX: answer and middle mode, four codecs, DTMF, 10-minute calls, restarts.",
  },
  {
    n: "03",
    t: "Browser extension",
    s: "request",
    d: "A Chrome extension for agents on web-based contact centres. It swaps the agent's microphone on the call for the processed stream, and plays the translation of the customer to the agent.",
    for: "Softphones that run in the browser, when you can't change the contact centre's media path. We share the package with your account: email to ask.",
    tested: "Fails safe: if our service is slow or unreachable, the agent's own microphone stays on the call.",
  },
];

const CHOOSER: [string, string, string][] = [
  ["A contact-centre vendor; agents use a web softphone", "Web-based contact centre", "Browser extension (on request)"],
  ["You, through an API or XML", "Programmable voice: Twilio, Telnyx, Plivo, Vonage, Exotel", "wss adapter for that platform"],
  ["You, on your own servers", "Own PBX: Asterisk 20.16+ / 21.11+ / 22.6+ / 23+, or FreeSWITCH", "wss adapter"],
  ["You, another PBX brand, or no dialplan changes", "Own PBX: any SIP PBX", "SIP extension (on request)"],
  ["Your code", "Voice-AI framework (Pipecat or other)", "v2 wss from a processor"],
  ["Your code", "Mobile app", "Carrier calls: that platform's adapter. In-app audio: v2 wss from your backend"],
  ["No phone system", "Files, a server, a script", "v2 wss, or the v1 stream API"],
];

const RECIPES: { id: string; name: string; s?: Status; tested: string; note: string; code: string; test: string }[] = [
  {
    id: "twilio",
    name: "Twilio",
    tested: "Simulator of the documented protocol",
    note: "Media Streams, bidirectional. Twilio's stream URL takes no query string, so every parameter, the key included, is a <Parameter>. Mint a token per call for TwiML you generate.",
    code: `<Response>
  <Connect>
    <Stream url="wss://${EDGE}/v2/twilio">
      <Parameter name="product" value="nearfield"/>
      <Parameter name="key" value="KEY"/>
    </Stream>
  </Connect>
</Response>`,
    test: "Put this in a TwiML Bin with product=echo, set it as a number's voice handler and call it: you hear yourself 0.1 s later. Two legs: both calls get the TwiML with the same session, leg=customer / leg=agent.",
  },
  {
    id: "telnyx",
    name: "Telnyx",
    tested: "Simulator of the documented protocol",
    note: "Set stream_bidirectional_mode to rtp (the default mp3 mode can't carry live audio). Telnyx reuses the URL when it reconnects, so use the key or a call-length token.",
    code: `curl -X POST https://api.telnyx.com/v2/calls/$CALL_CONTROL_ID/actions/streaming_start \\
  -H "Authorization: Bearer $TELNYX_API_KEY" -H "Content-Type: application/json" -d '{
  "stream_url": "wss://${EDGE}/v2/telnyx?product=nearfield&key=KEY",
  "stream_track": "inbound_track",
  "stream_bidirectional_mode": "rtp",
  "stream_bidirectional_codec": "PCMU",
  "stream_bidirectional_target_legs": "self"
}'`,
    test: "Answer a call, start streaming with product=echo, and speak: you hear yourself. TeXML <Stream> works the same way.",
  },
  {
    id: "plivo",
    name: "Plivo",
    tested: "Simulator of the documented protocol",
    note: "extraHeaders allow only letters and digits, so the key goes in the URL. Set contentType explicitly.",
    code: `<Response>
  <Stream bidirectional="true" keepCallAlive="true" contentType="audio/x-l16;rate=16000"
          extraHeaders="product=nearfield">wss://${EDGE}/v2/plivo?key=KEY</Stream>
</Response>`,
    test: "Return this from your answer URL with product=echo and call the number: you hear yourself.",
  },
  {
    id: "vonage",
    name: "Vonage",
    tested: "Simulator of the documented protocol",
    note: "Parameters go in the NCCO headers, the key in authorization. The WebSocket joins the conversation: connect only the caller's leg to it.",
    code: `[{"action": "connect",
  "endpoint": [{"type": "websocket",
    "uri": "wss://${EDGE}/v2/vonage",
    "content-type": "audio/l16;rate=16000",
    "headers": {"product": "nearfield", "session": "<conversation id>", "leg": "in"},
    "authorization": {"type": "custom", "value": "Bearer KEY"}}]}]`,
    test: "Answer with this NCCO and product=echo: you hear yourself.",
  },
  {
    id: "exotel",
    name: "Exotel",
    tested: "Simulator of the documented protocol",
    note: "Voicebot applet. Exotel allows only 3 query parameters, so parameters go in the path and the key in basic auth. Use 16 kHz for 100 ms chunks instead of 200 ms.",
    code: `wss://gsf:KEY@${EDGE}/v2/exotel/product=nearfield?sample-rate=16000
wss://gsf:KEY@${EDGE}/v2/exotel/product=accent/session=<id>/leg=customer?sample-rate=16000`,
    test: "A flow with the Voicebot applet set to product=echo; call its number: you hear yourself.",
  },
  {
    id: "asterisk-ws",
    name: "Asterisk: WebSocket channel",
    tested: "Real Asterisk 22.12, 10-minute calls (tested in our lab)",
    note: "For Asterisk 20.16+, 21.11+, 22.6+ or 23+. Asterisk connects out to us. websocket_client.conf, then the dialplan.",
    code: `[gsf]
type = websocket_client
uri = wss://${EDGE}/v2/asterisk
protocols = media
connection_type = per_call_config
username = gsf
password = KEY

exten => 500,1,Dial(WebSocket/gsf/c(slin16)v(product=nearfield))`,
    test: "Reload, call 500 with product=echo: you hear yourself, and core show channels lists the WebSocket/gsf channel.",
  },
  {
    id: "asterisk-audiosocket",
    name: "Asterisk: AudioSocket",
    s: "request",
    tested: "Real Asterisk 22.12, 10-minute calls (tested in our lab)",
    note: "On request (email us), not self-serve: AudioSocket needs a fixed TCP address, which the public host doesn't offer yet, so we set it up with you. On Asterisk 20.16+ / 21.11+ / 22.6+ / 23+ use the WebSocket channel instead: it is live. For any Asterisk 18+. AudioSocket carries only a UUID: bind one to your parameters first (func_curl), then connect. Outbound TCP 9092.",
    code: `exten => 520,1,Answer()
 same => n,Set(GSF=\${CURL(https://${EDGE}/v2/audiosocket/bind?product=nearfield&format=text&key=KEY)})
 same => n,AudioSocket(\${GSF},${EDGE}:9092)`,
    test: "Call 520 with product=echo: you hear yourself. An empty GSF means the bind failed (check the key). For 16 kHz use Dial(AudioSocket/.../c(slin16)).",
  },
  {
    id: "freeswitch",
    name: "FreeSWITCH",
    tested: "Real FreeSWITCH 1.10.12, 10 minutes, no drift (tested in our lab)",
    note: "mod_audio_fork in binary stream mode (the trailing true true 16000). Its JSON mode and the free mod_audio_stream can't play audio back. If the first start right after answer returns -ERR, retry once after 0.5 s.",
    code: `uuid_audio_fork <uuid> start wss://${EDGE}/v2/freeswitch?rate=16000&product=nearfield&key=KEY mono 16k gsf {} true true 16000`,
    test: "With product=echo on a bridged (or playing) channel: the command returns +OK and you hear yourself.",
  },
  {
    id: "pipecat",
    name: "Pipecat",
    tested: "Pipecat 1.18 pipelines (tested in our lab)",
    note: "v2 from Pipecat is live. Our pipecat-gsf frame processor (not on PyPI yet: email us for it) goes on the caller's audio, the bot's voice, or both, and fails open: audio passes through if our service is unreachable. Or write your own processor against v2 (see /skills.md, 5.9).",
    code: `from pipecat_gsf import GSFProcessor
pipeline = Pipeline([transport.input(),
    GSFProcessor(url="wss://${EDGE}/v2/stream", api_key=KEY, product="nearfield"),
    stt, llm, tts,
    GSFProcessor(url="wss://${EDGE}/v2/stream", api_key=KEY, product="antflash-us", direction="output"),
    transport.output()])`,
    test: "Use product=echo on the input and talk to the bot: its transcripts still look normal. Then switch to nearfield.",
  },
  {
    id: "sip",
    name: "SIP extension (any PBX)",
    s: "request",
    tested: "Real Asterisk 22 PBX (tested in our lab)",
    note: "On request (email us), not self-serve: the SIP service and /v2/sip/*, /v2/calls are not on the public host yet. Create an extension on your PBX for us and register it. Modes: answer (we answer: Lisn or a model), middle (we dial options.forward_to and bridge both legs through accent or translate), process (a model on the caller).",
    code: `curl -s -X POST https://${EDGE}/v2/sip/extensions -H "Authorization: Bearer $GSF_API_KEY" \\
  -H 'content-type: application/json' -d '{
  "host":"pbx.example.com","username":"2000","password":"<extension password>",
  "product":"translate","mode":"middle",
  "options":{"forward_to":"600","legs":[{"id":"agent","lang":"en"},{"id":"customer"}]}}'`,
    test: "Register with product=echo, mode=answer and call the extension: you hear yourself. Then mode=middle with a second phone as forward_to: each phone hears the other.",
  },
  {
    id: "extension",
    name: "Browser extension",
    s: "request",
    tested: "Headless Chrome, a real web phone on a lab PBX (tested in our lab)",
    note: "On request (email us): we share the package with your account. Load it, add your API key and product in Settings, then switch it on for your web phone's site.",
    code: `chrome://extensions → Developer mode → Load unpacked
Toolbar button → Settings: API key, service wss://${EDGE}, product, languages → Test connection
Open the web phone → "Use on this site" → reload`,
    test: "Call a colleague with a radio playing near you, product nearfield: the popup says Connected, and they hear you without the radio.",
  },
];

const LIMITS: { t: string; d: string }[] = [
  { t: "The v2 host scales to zero", d: "When idle it sleeps. POST /v2/tokens wakes it; if the answer says \"edge\":\"starting\", /v2/stream and the adapters accept connections once it is up: usually under a minute, up to 2 (HTTP 503 until then). Poll GET /v2/edge every 5 s until it says up, or retry a 503 every 5 s for up to 3 minutes. Wake it before a phone platform's first call. gsf_call_test.py does this for you." },
  { t: "How v2 errors arrive", d: "Not as HTTP statuses: an error message ({\"type\":\"error\",\"code\":..}), then the socket closes. Close code 4401 = auth (bad key or token); 4403 = early_access_required; other errors close normally. The only HTTP status on /v2/stream is 503 while the host starts." },
  { t: "Stream caps per seat", d: "Each key has a cap on streams at once (2 by default; see /v1/me). One session is one stream, whatever its legs, and each agent seat on a call is one session. Ask us to raise the cap to the number of seats on calls at the same time." },
  { t: "Calls over 15 minutes", d: "Supported. Tested in our lab: 30-minute Ant Flash sessions with no drift or lost audio, and a 15-minute Call Translate call as fast at the end as at the start. One v2 session lasts up to 60 minutes. v1 streams end at 14 minutes; open a new one. A v1 stream that receives no audio for 20 s (counted from ready, then from the last audio) ends with reason stopped: send silence to hold it open." },
  { t: "Always send the agent's language", d: "The customer's language is detected if you leave it out. But nothing can be translated into a language nobody has spoken yet: without the agent's, their greeting reaches the customer 6-10 s late." },
  { t: "Hindi and Urdu: pass a hint", d: "Spoken, they are very close: without a hint about 1 in 4 Urdu openers were taken for Hindi. Give the leg lang_hint [\"ur\"], or an allowed set. We never switch between them on our own." },
  { t: "Formats", d: "v2: pcm16, u-law or A-law at 8, 16, 24 or 48 kHz, the same both ways. Each adapter takes its platform's own formats. v1: 16-bit PCM in, the model's rate out." },
  { t: "Latency", d: "Model delay: Nearfield ~50 ms, Audio Upscaler ~45 ms, Ant Flash ~0.45 s, plus the network (the models run in Mumbai). Added by the route (measured in our lab): adapters 15-50 ms, SIP extension ~40 ms, browser extension ~75-105 ms. Call Translate: the translation starts about 1.5-2 s after the speaker does." },
];

export default function SkillsPage() {
  return (
    <Container className="py-8 sm:py-14">
      <p className="mono-label">skills · for AI coding agents</p>
      <h1 className="mt-3 max-w-4xl text-balance text-3xl font-semibold tracking-tight text-[var(--color-fg)] sm:text-5xl">
        Connect any of our voice products to any phone system.
      </h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
        One skill covers everything: the models, live accent conversion, Call Translate and Lisn, over WebSocket, a SIP
        extension on your PBX, or a browser extension. Give it to Claude Code, Codex, Cursor or any agent that can run
        commands. It picks the connection for your phone system, writes the config, places a test call and checks the
        audio both ways.
      </p>
      <div className="mt-6 max-w-3xl">
        <CopyLine text={PROMPT} />
      </div>
      <p className="mt-3 text-sm text-[var(--color-dim)]">
        The skill as a file: <a className="link-u" href="/skills.md">/skills.md</a> · test-call script:{" "}
        <a className="link-u" href="/skills/gsf_call_test.py">gsf_call_test.py</a> · model client:{" "}
        <a className="link-u" href="/models/skill/gsf_stream.py">gsf_stream.py</a>
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-[var(--color-muted)]">
        <span className="flex items-center gap-2"><Badge s="live" /> in production today</span>
        <span className="flex items-center gap-2"><Badge s="early" /> we switch it on for your account</span>
        <span className="flex items-center gap-2"><Badge s="request" /> not self-serve: set up with us</span>
      </div>
      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--color-muted)]">
        Any production API key works on the v2 host: the models, Call Translate (<code>translate</code>), live accent
        conversion (<code>accent</code>) and <code>echo</code> over <code>/v2/stream</code> and every WebSocket platform adapter are live for every account.{" "}
        <code>lisn</code> (a Lisn agent through this API) is refused with <code>early_access_required</code> until we switch your account on (write to{" "}
        <a href={`mailto:${SITE.email}`} className="link-u">{SITE.email}</a>). Meanwhile, or without early access:
        prototype with the models or Call Translate over v2, or the v1 stream API (sections 3 and 4 of{" "}
        <a className="link-u" href="/skills.md">/skills.md</a>).
      </p>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--color-muted)]">
        Every session is recorded, input and output, and belongs to your account: list, download and delete recordings with{" "}
        <code>/v1/recordings</code>. Sessions on free credit are always recorded; paid accounts can keep a session out with{" "}
        <code>&quot;store&quot;: false</code> (section 10 of{" "}
        <a className="link-u" href="/skills.md">/skills.md</a>, <Link className="link-u" href="/data-policy">data policy</Link>).
      </p>

      {/* ───────────── INSTALL ───────────── */}
      <H2 id="install" label="install">Install the skill</H2>
      <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
        Or skip the install and paste the line above. Sign-up starts in the terminal: your agent asks for your email, you
        click the link we send, and the agent picks up an API key with $20 of credit for 90 days. The credit is released
        gradually ($2 at once, then about $2 a day, all of it after 7 days); sign-ups from cloud or hosting networks wait
        24 h before the first release.
      </p>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {INSTALL.map((x) => (
          <div key={x.t} className="card flex min-w-0 flex-col p-6">
            <h3 className="text-lg font-semibold text-[var(--color-fg)]">{x.t}</h3>
            <p className="mt-1 text-sm text-[var(--color-muted)]">{x.d}</p>
            <Code>{x.c}</Code>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-[var(--color-dim)]">
        By hand: copy the skill folder into <code>.claude/skills/</code>, <code>.agents/skills/</code> or{" "}
        <code>.gemini/skills/</code>. Source:{" "}
        <a className="link-u" href="https://github.com/Ground-State-Foundry/voice-skill" target="_blank" rel="noopener noreferrer">
          github.com/Ground-State-Foundry/voice-skill ↗
        </a>
        . MCP server listing, with its tools and an online inspector:{" "}
        <a className="link-u" href="https://glama.ai/mcp/connectors/io.github.Ground-State-Foundry/voice-models" target="_blank" rel="noopener noreferrer">
          Glama ↗
        </a>
      </p>

      {/* ───────────── PRODUCTS ───────────── */}
      <H2 id="products" label="products">What each product does on a call</H2>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <h3 className="text-xl font-semibold text-[var(--color-fg)]">Audio models</h3>
        <Badge s="live" />
      </div>
      <p className="mt-2 max-w-2xl text-sm text-[var(--color-muted)]">
        One leg: the audio you send comes back processed. Live for every account on the v1 and v2 stream APIs and on
        phone calls through the WebSocket adapters.
      </p>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {MODELS.map((m) => (
          <div key={m.id} className="card flex flex-col p-6">
            <div className="flex items-baseline justify-between gap-3">
              <Link href={m.href} className="text-lg font-semibold text-[var(--color-fg)] hover:underline">{m.name}</Link>
              <code className="text-xs text-[var(--color-dim)]">{m.id}</code>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">{m.does}</p>
            <p className="mt-2 text-xs text-[var(--color-dim)]">Options: {m.opts}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap items-center gap-3">
        <h3 className="text-xl font-semibold text-[var(--color-fg)]">In-call products</h3>
      </div>
      <p className="mt-2 max-w-2xl text-sm text-[var(--color-muted)]">
        Two legs, agent and customer. We sit between them, so each hears something different.
      </p>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {CALL_PRODUCTS.map((p) => (
          <div key={p.id} className="card flex flex-col p-6">
            <div className="flex items-baseline justify-between gap-3">
              {p.href ? (
                <Link href={p.href} className="text-lg font-semibold text-[var(--color-fg)] hover:underline">{p.name}</Link>
              ) : (
                <span className="text-lg font-semibold text-[var(--color-fg)]">{p.name}</span>
              )}
              <span className="flex items-center gap-3">
                <code className="text-xs text-[var(--color-dim)]">{p.id}</code>
                <Badge s={p.s} />
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-fg)]">{p.does}</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">{p.hears}</p>
            <p className="mt-2 text-xs text-[var(--color-dim)]">Options: {p.opts}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 flex flex-wrap items-center gap-3">
        <h3 className="text-xl font-semibold text-[var(--color-fg)]">AI voice agent</h3>
      </div>
      <div className="mt-5 card p-6">
        <div className="flex items-baseline justify-between gap-3">
          <Link href="/products/lisn" className="text-lg font-semibold text-[var(--color-fg)] hover:underline">Lisn</Link>
          <code className="text-xs text-[var(--color-dim)]">lisn</code>
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--color-muted)]">
          Talks with your customers, answers from your own business knowledge, books appointments and hands over to a
          person.
        </p>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--color-muted)]">
          Lisn has its own skills and its own sign-up. Start at <Link className="link-u" href="/skill">/skill</Link>, or
          go straight to the one you need.
        </p>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm font-semibold text-[var(--color-fg)]">AI agents: phone, website chat, web voice</p>
              <Badge s="live" />
            </div>
            <p className="mt-2 text-sm text-[var(--color-muted)]">
              One agent, built from one JSON flow, serves all three channels. Paste{" "}
              <code className="break-all">https://my.groundstatefoundry.com/skill/flows</code> into your coding agent.
            </p>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm font-semibold text-[var(--color-fg)]">Quick website chat install</p>
              <Badge s="live" />
            </div>
            <p className="mt-2 text-sm text-[var(--color-muted)]">
              No flow to design. Paste <code className="break-all">https://my.groundstatefoundry.com/skill</code> into your
              coding agent; it adds one script tag.
            </p>
            <Code>{`<script src="${LISN_WIDGET_SRC}" data-agent="AGENT_ID" async></script>`}</Code>
          </div>
        </div>
        <p className="mt-5 max-w-3xl text-sm leading-relaxed text-[var(--color-muted)]">
          A Lisn agent on your own phone system through this API (product <code>lisn</code> on a platform adapter) is
          switched on per account: write to us. A SIP extension in answer mode and outbound calls
          (<code>POST /v2/calls</code>) are on request.
        </p>
      </div>

      {/* ───────────── ROUTES ───────────── */}
      <H2 id="connect" label="connect">Three ways to connect</H2>
      <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
        All three run every product above. One API key works for all of them. WebSocket is self-serve today; the SIP
        extension and the browser extension are set up with us.
      </p>
      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {ROUTES.map((r) => (
          <div key={r.n} className="card flex flex-col p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="mono-label">{r.n}</span>
              <Badge s={r.s} />
            </div>
            <h3 className="mt-3 text-xl font-semibold text-[var(--color-fg)]">{r.t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-fg)]">{r.d}</p>
            <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]"><span className="text-[var(--color-dim)]">For: </span>{r.for}</p>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]"><span className="text-[var(--color-dim)]">Tested: </span>{r.tested}</p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-[var(--color-dim)]">
        From code without a phone system: v2 over WebSocket, or the simpler v1 stream API (16-bit PCM over JSON), both
        live for the four models for every account.
      </p>

      <h3 className="mt-14 text-2xl font-semibold tracking-tight text-[var(--color-fg)]">Which one do I use?</h3>
      <div className="mt-5 overflow-x-auto rounded-xl border border-[var(--color-border)]">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-border)] bg-[var(--color-panel-2)]">
              <th className="px-4 py-3 font-medium text-[var(--color-muted)]">Who owns the phone system</th>
              <th className="px-4 py-3 font-medium text-[var(--color-muted)]">What you have</th>
              <th className="px-4 py-3 font-medium text-[var(--color-muted)]">Use</th>
            </tr>
          </thead>
          <tbody>
            {CHOOSER.map(([who, what, use]) => (
              <tr key={what} className="border-b border-[var(--color-border)] last:border-0">
                <td className="px-4 py-3 text-[var(--color-muted)]">{who}</td>
                <td className="px-4 py-3 text-[var(--color-fg)]">{what}</td>
                <td className="px-4 py-3 font-medium text-[var(--color-fg)]">{use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ───────────── RECIPES ───────────── */}
      <H2 id="recipes" label="recipes">Per-platform recipes</H2>
      <p className="mt-4 max-w-2xl leading-relaxed text-[var(--color-muted)]">
        <code>KEY</code> is your API key, or a short-lived token from <code className="break-all">POST https://{EDGE}/v2/tokens</code> for
        config other people can read. Test every platform with product <code>echo</code> first: you should hear yourself
        about 0.1 s later. For accent and translate, each call leg gets its own stream with the same <code>session</code>{" "}
        and <code>leg</code> = <code>agent</code> or <code>customer</code>; don&apos;t also bridge the two calls yourself.
      </p>
      <div className="mt-8 space-y-3">
        {RECIPES.map((r) => (
          <details key={r.id} id={r.id} className="card group min-w-0 scroll-mt-20 p-0">
            <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 px-6 py-4">
              <span className="text-lg font-semibold text-[var(--color-fg)]">{r.name}</span>
              <span className="flex items-center gap-3">
                <span className="hidden text-xs text-[var(--color-dim)] sm:inline">{r.tested}</span>
                <Badge s={r.s ?? "live"} />
                <span className="text-[var(--color-dim)] transition-transform group-open:rotate-90">›</span>
              </span>
            </summary>
            <div className="border-t border-[var(--color-border)] px-6 pb-6 pt-4">
              <p className="text-sm leading-relaxed text-[var(--color-muted)]">{r.note}</p>
              <Code>{r.code}</Code>
              <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)]">
                <span className="font-medium text-[var(--color-fg)]">Test call: </span>{r.test}
              </p>
              <p className="mt-2 text-xs text-[var(--color-dim)] sm:hidden">Tested: {r.tested}</p>
            </div>
          </details>
        ))}
      </div>
      <p className="mt-4 text-sm text-[var(--color-dim)]">
        Two-leg setups, tokens per call, outbound calls and the full protocol are in{" "}
        <a className="link-u" href="/skills.md">/skills.md</a>.
      </p>

      {/* ───────────── LIMITS ───────────── */}
      <H2 id="limits" label="formats · latency · limits">What to know before you go live</H2>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {LIMITS.map((x) => (
          <div key={x.t} className="card p-6">
            <h3 className="text-lg font-semibold text-[var(--color-fg)]">{x.t}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">{x.d}</p>
          </div>
        ))}
      </div>

      {/* ───────────── PRICING ───────────── */}
      <H2 id="pricing" label="pricing">Pricing</H2>
      <div className="mt-8 card p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm font-semibold text-[var(--color-fg)]">Models, per minute of audio</p>
          <Badge s="live" />
        </div>
        <dl className="mt-4 grid max-w-3xl gap-x-8 gap-y-2 text-sm sm:grid-cols-3">
          {API_PRICES.map((x) => (
            <div key={x.name} className="flex items-baseline justify-between gap-3 sm:block">
              <dt className="text-[var(--color-muted)]">{x.name}</dt>
              <dd className="shrink-0 whitespace-nowrap tabular-nums text-[var(--color-fg)] sm:mt-1">
                {x.price} <span className="text-[var(--color-dim)]">/ min</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-[var(--color-muted)]">
          Options: <code>nf</code> (Upscaler, Ant Flash) and <code>up</code> (Ant Flash), +$0.002 / min each. The same
          prices apply on v1 and v2; <code>echo</code> (v2) is $0.001 / min. Current
          prices come from the API: <code className="break-all">GET https://api.groundstatefoundry.com/v1/models</code>.
          New accounts get $20 of credit for 90 days, released gradually: $2 at once, then about $2 a day, all of it
          after 7 days (sign-ups from cloud or hosting networks wait 24 h before the first release). Bought credit is
          never limited.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[var(--color-border)] pt-6">
          <p className="text-sm font-semibold text-[var(--color-fg)]">Call Translate</p>
          <Badge s="live" />
        </div>
        <p className="mt-3 text-sm text-[var(--color-muted)]">
          <span className="tabular-nums text-[var(--color-fg)]">{CT.perDirection}</span> per minute per direction: a
          normal two-way call (agent ↔ customer) is{" "}
          <span className="tabular-nums text-[var(--color-fg)]">{CT.twoWay} / min</span>, flat. Nearfield on both legs is
          included, on by default. Billed for call time while the session is open, not only speech
          time. The $20 sign-up credit covers about {CT.creditMinutes} minutes of two-way calls. Raw translation models
          elsewhere cost about $0.034–0.037 per minute for one direction, without the phone integration. One-way
          translation on request.
        </p>
        <p className="mt-6 text-sm text-[var(--color-muted)]">
          <span className="font-semibold text-[var(--color-fg)]">Live accent conversion and Lisn:</span>{" "}
          no published price yet.{" "}
          <Link href="/contact" className="link-u">Contact us</Link> or write to{" "}
          <a href={`mailto:${SITE.email}`} className="link-u">{SITE.email}</a>.
        </p>
      </div>

      <p className="mt-12 text-sm text-[var(--color-muted)]">
        Early access, on-request routes (SIP extension, AudioSocket, browser extension) or more streams at once: <a href={`mailto:${SITE.email}`} className="link-u">{SITE.email}</a>
        <span className="mx-3 text-[var(--color-dim)]">·</span>
        <Link href="/models/live" className="link-u">Hear the models live →</Link>
      </p>
    </Container>
  );
}
