---
name: ground-state-foundry-voice
description: Connect Ground State Foundry's real-time voice products to any phone system or app. Nearfield (keep only the caller's voice), Audio Upscaler (phone audio to 48 kHz), Ant Flash (Indian English accent to American or Arabic-accented English, same voice), live accent conversion on calls, Call Translate (speech-to-speech translation between agent and customer, 70+ languages) and the Lisn AI voice agent. Covers sign-up and API keys, picking a connection method (WebSocket, platform adapters for Twilio, Telnyx, Plivo, Vonage, Exotel, Asterisk, FreeSWITCH and Pipecat, a SIP extension on your PBX, or a browser extension for web-based contact centres), copy-paste configuration, a test call and checking audio both ways.
metadata:
  version: "2.10.0"
---


# Ground State Foundry voice products

Start here: https://groundstatefoundry.com/skill.md (every Ground State Foundry product and which skill to use; Lisn AI agents have their own skills).

Real-time voice products for live calls. Audio goes in as it is spoken, and what each person should hear comes back
as it is made. This file tells an AI coding agent (or the engineer working with it) how to connect any of them to
any phone system, step by step.

Status of each part:

| part | status |
|---|---|
| Models: Nearfield, Audio Upscaler, Ant Flash US, Ant Flash Arabic, over the v1 stream API | **LIVE** |
| v2 session protocol (`/v2/stream`, `/v2/tokens`) with the models and `echo` | **LIVE** |
| Call Translate (`translate`), two-way, on v2 and the WebSocket adapters | **LIVE** ($0.04 per minute per direction) |
| WebSocket platform adapters: Twilio, Telnyx, Plivo, Vonage, Exotel, Asterisk WebSocket channel, FreeSWITCH mod_audio_fork; Pipecat over v2 | **LIVE** |
| Live accent conversion on calls (`accent`), on v2 and the WebSocket adapters | **LIVE** ($0.009 per minute) |
| Lisn AI agents: phone calls, website chat and web voice, one agent from a JSON flow (section 7) | **LIVE** (own skill and sign-up) |
| A Lisn agent on your own phone system through this API's adapters (`product=lisn`, section 7.1) | **SWITCHED ON PER ACCOUNT** (email us) |
| Asterisk AudioSocket, SIP extension (`/v2/sip/*`, `/v2/calls`), browser extension, one-way Call Translate | **ON REQUEST** (email us) |
| Quick website chat assistant install (script tag, no flow) | **LIVE** (section 7) |
| Session recordings: list, download, delete (`/v1/recordings`) | **LIVE** |
| Saved voices for Ant Flash and `accent` (`/v1/voices`, `voice_id`): converted from the first word | **LIVE** |

Live parts work on any production API key, no request needed. Lisn agents are live and need no request (section 7);
only connecting one through this API's adapters (`lisn`) is refused with `early_access_required` until the account is switched on: write to
hello@groundstatefoundry.com with the account's email and what you want to connect. Meanwhile, or without early
access: prototype with the models or Call Translate over v2 (section 4), or the v1 stream API (section 3). **On request** routes are not
self-serve: they are set up with us, so write to hello@groundstatefoundry.com before building against them. Tell the
user all this before you build against anything not marked LIVE.

Hosts:

- Account API (live): `https://api.groundstatefoundry.com`
- v1 model streams (live): `wss://stream.groundstatefoundry.com`
- v2 sessions, tokens and adapters (live): `wss://edge.groundstatefoundry.com`, `https://edge.groundstatefoundry.com`
- Client scripts: `https://groundstatefoundry.com/models/skill/gsf_stream.py` (v1),
  `https://groundstatefoundry.com/skills/gsf_call_test.py` (v2 test call). Installed as a skill, both are also in
  `scripts/` next to this file.

One API key works for everything (v1 and v2).

Install this skill (optional: an agent can also just read this file):

- Any agent, with skills.sh (needs Node 20+): `npx skills add Ground-State-Foundry/voice-skill`
- Claude Code plugin: `/plugin marketplace add Ground-State-Foundry/voice-skill`, then
  `/plugin install voice-models@ground-state-foundry`
- Gemini CLI extension: `gemini extensions install https://github.com/Ground-State-Foundry/voice-skill`
- MCP server (read-only docs: this guide, live models and prices, the client scripts), for any MCP client:
  `https://api.groundstatefoundry.com/mcp` (Streamable HTTP, no auth). Claude Code:
  `claude mcp add --transport http ground-state-foundry https://api.groundstatefoundry.com/mcp`

## 0. Pick the product

| product id | what it does on a call | legs | what each leg hears |
|---|---|---|---|
| `nearfield` | keeps only the voice nearest the microphone; removes noise and other people talking | 1 (`in`) | its own audio, cleaned |
| `upscaler` | rebuilds phone-band speech (8 or 16 kHz) as full-band 48 kHz | 1 (`in`) | its own audio, upscaled |
| `antflash-us` | Indian English accent to American English, same voice | 1 (`in`) | its own audio, accent converted |
| `antflash-ar` | Indian English accent to Arabic-accented English, same voice | 1 (`in`) | its own audio, accent converted |
| `accent` | live accent conversion between an agent and a customer | `agent` + `customer` | customer hears the agent through Ant Flash (`voice`: `us` or `ar`); agent hears the customer as is |
| `translate` | Call Translate: each side speaks their own language, more than 70 languages | `agent` + `customer`, each with `lang` | each hears the other's own voice turned down plus the translation into their language |
| `lisn` | the Lisn AI voice agent answers or places the call | `caller` | Lisn's voice |
| `echo` | for testing the plumbing: returns audio after 100 ms | 1 or 2 | one leg: itself; two legs: the other leg |

Options, per product (anything else is ignored):

| product | options |
|---|---|
| `nearfield` | none |
| `upscaler` | `nf` = run Nearfield on the input first |
| `antflash-us`, `antflash-ar` | `nf` = run Nearfield on the input first; `up` = Audio Upscaler on the output (48 kHz) |
| `accent` | `voice` (`us` default, or `ar`); `nf` (default ON); `up` (only with a 48 kHz session format) |
| `translate` | `nf` (default ON, included in the price); `original` = `duck` (default, the other's voice at -16 dB under the translation) \| `mute` \| `full`; `duck_db` (default -16) |
| `lisn` | `agent_id` (required) |
| `echo` | none needed |

Ant Flash learns the speaker's voice from their first ~3 seconds of speech; until then it passes their own audio
through.

## 1. Sign up and get a key (live)

Sign-up is by email link, like a device login: you start it, the user clicks a link in an email, and you collect
the key by polling. You never see or need a code.

1. Ask the user for their email (a work or personal address; temporary-mailbox domains are refused), then:

```bash
curl -s -X POST https://api.groundstatefoundry.com/v1/signup -H 'content-type: application/json' -d '{"email":"you@company.com"}'
# -> {"signup_id": "su_...", "poll_url": "https://api.groundstatefoundry.com/v1/signup/su_...", "next": "..."}
```

2. Tell the user: "Open the email from Ground State Foundry and click **Confirm and get my key**. The link works
   once, for 15 minutes." The link opens a page on groundstatefoundry.com that runs a short automatic browser check
   (a second or two, nothing to click) and then creates the account and key.
3. Right away, poll `poll_url` every 3 seconds until it returns the key (stop after 15 minutes):

```bash
while :; do
  r=$(curl -s https://api.groundstatefoundry.com/v1/signup/su_...)                      # the poll_url from step 1
  case "$r" in *api_key*) echo "$r"; break;; *'"pending"'*) sleep 3;; *) echo "$r"; break;; esac
done
```

`{"status":"pending"}` means the user has not clicked yet: keep polling. The key is handed out **once**: to you, as
long as you are polling when the user clicks; if nobody is polling (for example the user signed up from a terminal and
walked away), the confirmation page shows it to the user instead, and your poll then answers
`410 already_collected` with `"to": "page"`: ask the user to paste the key. `404 expired`: the link was not
clicked within 15 minutes; start again. Other errors (`too_many_from_network`, `too_many`, `disabled`) come with a
message to show the user.

The reply has `api_key` (starts with `gsf_`). It is shown once: store it as `GSF_API_KEY` in the user's environment
or secret store, never in code, config committed to git, or chat logs. Signing up again with the same email gives a
new key and revokes the old one. New accounts get $20 of credit, valid 90 days. Starter credit is released
gradually: $2 at once, then $2 a day in hourly steps (about $16 released by the end of day 6), and the rest (about
$4) at the 7-day mark, so all $20 after 7 days. Sign-ups from cloud or hosting networks wait 24 hours before the first
release (all $20 after 8 days). `/v1/me` always shows `locked_usd` (not yet released), `next_release_usd` and
`next_release_at` (null when nothing is locked). Bought credit is never limited.

```bash
curl -s https://api.groundstatefoundry.com/v1/me    -H "Authorization: Bearer $GSF_API_KEY"   # balance, credit expiry, stream cap, streams running
curl -s https://api.groundstatefoundry.com/v1/usage -H "Authorization: Bearer $GSF_API_KEY"   # recent streams: model, seconds, cost
curl -s -X POST https://api.groundstatefoundry.com/v1/keys/rotate -H "Authorization: Bearer $GSF_API_KEY"   # new key, old one stops working
```

**Short-lived tokens** (live), for anything that puts a credential in a URL or a phone-system config that
other people can read:

```bash
curl -s -X POST https://edge.groundstatefoundry.com/v2/tokens -H "Authorization: Bearer $GSF_API_KEY"
# {"token":"gst_...","expires_in":300,"edge":"up"}   enough to START a stream within 5 minutes
curl -s -X POST https://edge.groundstatefoundry.com/v2/tokens -H "Authorization: Bearer $GSF_API_KEY" \
  -H 'content-type: application/json' -d '{"session":"<call id>","ttl":"call"}'
# a call-length token for that one session id: valid while the call lives, plus 2 minutes to reconnect
```

Prefer a token minted per call over the raw key in TwiML, NCCOs, dialplans and URLs.

**The v2 host scales to zero when idle.** `POST /v2/tokens` wakes it: if the answer carries `"edge":"starting"`, the
host needs time (usually under a minute, up to 2) before `/v2/stream` and the adapters accept connections (until then they answer HTTP 503). The
token is valid anyway. What a client should do:
1. Poll `GET https://edge.groundstatefoundry.com/v2/edge` (no auth) every 5 s until it answers `{"edge":"up"}`
   (`"starting"` = wait; `"down"` = idle, `POST /v2/tokens` wakes it), then connect. Give up after 3 minutes.
2. If a connect fails with HTTP 503, wait 5 s and retry, for up to 3 minutes.
3. Before a phone platform's first call of the day, wake the host first (a token request, or a test call): a platform
   that gets a 503 drops the stream and the call goes on without us.
`gsf_call_test.py` does steps 1-2 for you.

## 2. Pick the connection method (decision tree)

Ask the user these questions in order and stop at the first match.

1. **Is it an AI agent that talks to customers (phone, website chat or web voice)?** → Lisn, section 7 (its own skills).
2. **Is it audio in your own code (files, a server, an app), with one of the four models?** → v1 stream API (live),
   section 3. For two-leg products (`accent`, `translate`) or phone formats (u-law/A-law 8 kHz) → v2 session
   protocol, section 4.
3. **Is it phone calls? Who owns the phone system?**
   - **Agents work in a web-based contact centre (the softphone runs in Chrome) and you can't change its media path**
     → browser extension, section 6b (on request: email us).
   - **A programmable voice platform you control by API or XML**: Twilio, Telnyx, Plivo, Vonage, Exotel → that
     platform's adapter, section 5 (live).
   - **Your own PBX**:
     - Asterisk 20.16+ / 21.11+ / 22.6+ / 23+ → Asterisk WebSocket channel adapter (5.6);
     - older Asterisk 18+ → AudioSocket adapter (5.7, on request: email us);
     - FreeSWITCH → mod_audio_fork adapter (5.8);
     - any other PBX that can register a SIP extension, or when you would rather not touch the dialplan → SIP
       extension, section 6 (on request: email us).
   - **A voice-AI framework**: Pipecat → v2 from a Pipecat processor (5.9); any other framework → v2 session
     protocol (section 4) from your pipeline.
   - **A mobile app**: calls that go through a carrier or a programmable voice platform → that platform's adapter;
     audio inside your own app → v2 session protocol from your backend or the app (no mobile SDK yet).

| who owns the phone system | typical setup | use |
|---|---|---|
| a contact-centre vendor, agents in a browser | web softphone | browser extension (on request) |
| you, programmable voice | Twilio, Telnyx, Plivo, Vonage, Exotel | wss adapter |
| you, own PBX | Asterisk 20.16+ / 21.11+ / 22.6+ / 23+, FreeSWITCH | wss adapter |
| you, own PBX, other brand, or no dialplan changes | any SIP PBX | SIP extension (on request) |
| your own code | voice-AI framework, server, mobile backend | v2 wss |

Before configuring a platform, always run the test call with product `echo` first, then switch to the real product.

## 3. v1 stream API: one model, from code (LIVE)

Live for every account, no early access needed. The simplest way to run one model from your own code or a server
(16-bit PCM over JSON). For phone formats (u-law/A-law), binary audio or anything on a phone platform, use v2
(section 4), which runs the same models at the same prices.

```bash
curl -sO https://groundstatefoundry.com/models/skill/gsf_stream.py
pip install websockets numpy            # scipy optional (better resampling); sounddevice for --mic
export GSF_API_KEY=gsf_...
python gsf_stream.py --model antflash-us input.wav output.wav           # file, sent at real-time pace
python gsf_stream.py --model antflash-ar --nf --up input.wav output.wav # isolation first, 48 kHz out
python gsf_stream.py --model nearfield --mic output.wav                 # microphone; Ctrl-C to stop
```

Model ids here: `nearfield`, `upscaler`, `antflash-us`, `antflash-ar`. `--nf` works with `upscaler` and Ant Flash,
`--up` with Ant Flash only (section 0). Input: any 16-bit PCM WAV. A file takes as long
as it plays. Protocol, to write your own client: WebSocket `wss://stream.groundstatefoundry.com` with
`Authorization: Bearer <key>`, JSON text messages:

1. send `{"action":"start","model":"antflash-us","nf":0,"up":0}` (`nf`/`up` as in section 0; ignored where they
   don't apply)
   Add `"store":false` to keep this session out of your recordings (paid accounts only, section 10). Ant Flash: add `"voice_id":"v_..."`
   (a saved voice, section 11) and the speech is converted from the first word, with no learning phase.
2. receive `{"t":"route","worker":"<id>"}` and `{"t":"ready","sr":<output rate>,"algo_ms":<model look-ahead>}`, in
   either order (a cold start sends `{"t":"status",...}` first and takes a few seconds): wait for both
3. every ~100 ms, in real time: `{"action":"audio","to":"<worker id>","n":<samples sent before>,"pcm":"<base64 int16 LE, 16 kHz mono>"}`
4. receive `{"t":"out","pcm":"<base64 int16 at sr>","end":<output samples so far>}`. Ant Flash: pieces marked `"ref":1`
   are the speaker's own sound while it learns the voice; `{"t":"enrolled",...}` marks the switch
5. finish: ~1 s of silence, then `{"action":"stop","to":"<worker id>"}`; receive `{"t":"end","reason":...}`

v1 limits: one stream lasts up to 14 minutes (`reason: "max_duration"`; open a new one, the script does this for
files); a stream that receives no audio for 20 s ends with `reason: "stopped"` (the 20 s count from `ready`, then
from the last audio received, so send silence to hold a stream open); billing per minute open or per minute of audio sent, whichever is
more. Errors: 401 bad key, 402 no credit, 403 disabled, 429 too many requests; `stream_limit`, `out_of_credit`,
`bad_model`, `busy`, `could_not_start`.

## 4. v2 session protocol (LIVE for the models, `translate`, `accent` and `echo`; `lisn`: switched on per account)

Every adapter and route runs on this. Use it directly from your own code, a voice-AI pipeline or a mobile backend.
Any production key works. Products open to every account: `nearfield`, `upscaler`, `antflash-us`, `antflash-ar`,
`translate`, `echo`. First read "The v2 host scales to zero" in section 1.

`wss://edge.groundstatefoundry.com/v2/stream`, auth: header `Authorization: Bearer <key>`, or `?token=<gst_...>`.

```
client -> {"type":"start","product":"translate",
           "legs":[{"id":"agent","lang":"en"},{"id":"customer","lang_hint":["ur"]}],
           "format":{"encoding":"pcm16","rate":16000},      # pcm16 | ulaw | alaw; 8000 | 16000 | 24000 | 48000; same both ways
           "options":{"original":"duck"}}
server -> {"type":"ready","session":"<id>","legs":[{"id":"agent","algo_ms":..},..],"format":{..},"algo_ms":..}
client -> BINARY frames: byte 0 = leg index (order of "legs"), then raw audio in the session format; 20 ms each recommended
server -> BINARY frames: byte 0 = index of the leg that should HEAR it; paced in real time
server -> {"type":"transcript","leg":"customer","to":"agent","text":"..","translation":"..","final":true,"lang":..}   (translate)
server -> {"type":"status",...}   e.g. {"about":"lang","leg":"customer","lang_detected":"es","confidence":0.99}
server -> {"type":"error","code":"bad_request"|"auth"|"early_access_required"|"out_of_credit"|"stream_limit"|"busy"|"internal","msg":".."}
client -> {"type":"ping","t":<ms>}    server -> {"type":"pong","t":<ms>}
client -> {"type":"stop"}             server -> {"type":"end","reason":"stopped"|"max_duration"|"out_of_credit"|"error"}
```

- Leave `legs` out to get the product's default legs (`in`, or `agent` + `customer`).
- Clients that can't send binary may send `{"type":"audio","leg":"agent","data":"<base64>"}`.
- A silent or absent leg is fine: a two-leg product works with one leg present.
- With a call-length token, the start message must carry `"session":"<the id the token was minted for>"`.
- **How refusals arrive.** Once the WebSocket is open, errors are not HTTP statuses: the server sends
  `{"type":"error","code":..,"msg":..}` and then closes the socket. The close code says why: **4401** = `auth` (bad
  key, or an expired or wrong token); **4403** = `early_access_required` (`lisn` on an
  account without early access: email hello@groundstatefoundry.com; meanwhile, or without early access: prototype
  with the models); a normal close (1000) after other errors (`bad_request`, `out_of_credit`, `stream_limit`,
  `busy`). Read the error message before the close. The only HTTP status you will see on `/v2/stream` is **503**
  while the host is starting (section 1): retry.

**Test call (v2, from a terminal):**

```bash
curl -sO https://groundstatefoundry.com/skills/gsf_call_test.py
pip install "websockets>=14" numpy
export GSF_API_KEY=gsf_...            # GSF_EDGE overrides the host; GSF_TOKEN=gst_... is used instead of the key if set
# a mono 16-bit 16 kHz WAV of speech: in.wav
python gsf_call_test.py --product echo in.wav out.wav                                         # plumbing: out.wav = in.wav, 0.1 s later
python gsf_call_test.py --product echo --legs agent,customer --leg agent in.wav out.wav       # two legs: the customer hears the agent
python gsf_call_test.py --product nearfield in.wav out.wav
python gsf_call_test.py --product translate --legs agent:en,customer:es --leg agent in.wav out.wav
# phone formats: the WAV is 16-bit PCM at --rate; --encoding ulaw|alaw converts it both ways (out.wav is 16-bit PCM)
python gsf_call_test.py --product echo --encoding ulaw --rate 8000 in8k.wav out.wav           # a mono 16-bit 8 kHz WAV
```

If the host is asleep, the script wakes it and waits (usually under a minute, up to 2; it gives up after 3). For `translate` it sends 4 s of
silence after the WAV and waits up to 6 s for the last final transcript before it stops (other products: 1 s). A leg
that heard only silence is labelled "(silence only)". With `GSF_TOKEN` set it connects with `?token=` and sends no
`Authorization` header (it can't wake a sleeping host then: the token request already did). It prints a plain reason, not a traceback,
when it can't connect, the key is refused (4401), the product needs early access (4403) or the host is still
starting (503).

**Verify:** the script prints `ready` with the legs, then each leg that heard audio and for how long. Listen to the
output: `echo` must sound like the input; `nearfield` the same voice without the background; `translate` the
Spanish translation over the English, turned down. Check both directions of a two-leg product by running once with
`--leg agent` and once with `--leg customer`.

## 5. Platform adapters (LIVE; AudioSocket on request)

Each adapter speaks the platform's own media-stream protocol. One platform stream = one leg. Live for any production
key with the models, `translate`, `accent` and `echo`; `lisn` needs your account switched on. Asterisk AudioSocket (5.7) is on
request. The host scales to zero: wake it before the first call (section 1).

Parameters (every platform):

| name | meaning |
|---|---|
| `product` | required: a product id from section 0 |
| `session` | pairing id: the same value on both streams of a two-leg call (e.g. the call id), up to 128 characters |
| `leg` | which leg this stream is: `agent` / `customer` (default: the product's first leg) |
| `legs` | full leg list on the first stream, e.g. `agent:en,customer:es` (`id[:lang]`) |
| `lang`, `peer_lang` | translate shorthand: this leg's language, the other leg's language |
| `key` or `token` | credential, where the platform can't send an `Authorization` header |
| `options` | a JSON object, or flat `nf`, `up`, `voice`, `original`, `duck_db`, `agent_id` |

Rules for two-leg products (`accent`, `translate`): a two-leg call is **two platform streams with the same
`session`**, one per call leg (the customer's call and the agent's call). We are the bridge between them, so the
platform must NOT also bridge the two calls directly. Both streams must use the same audio format. A dropped stream
may reconnect with the same `session` + `leg` within 5 s.

Below, `KEY` = the API key or a token from `POST /v2/tokens`. In config that is generated per call, use a token.

**Generic test call for any platform:**
1. Configure the platform with `product=echo` (one leg).
2. Call the number / extension and speak. **Pass:** you hear yourself about 0.1 s later. That proves audio goes in
   and comes back.
3. Two legs: configure both calls with `product=echo`, the same `session`, `leg=customer` / `leg=agent`. Speak on the
   customer phone: the agent phone hears it. Speak on the agent phone: the customer phone hears it. That proves both
   directions.
4. Switch `product` to the real one and repeat: `nearfield` (talk with a TV or another person in the background:
   they are gone), `accent` (the customer phone hears the agent with the new accent after the first ~3 s of speech),
   `translate` (each phone hears the other's words in its own language).
5. If nothing comes back: check the platform's stream logs for the WebSocket closing and its close reason
   (an `auth` error = bad key or expired token; `bad_request` = a wrong parameter).

### 5.1 Twilio (Media Streams, bidirectional)

Status: built and tested against a simulator of Twilio's documented protocol; not yet run on a real Twilio account.
Twilio's `<Stream url>` takes no query string, so every parameter, the key included, is a `<Parameter>`.
Bidirectional streams carry only the caller's (inbound) track, and a call can have only one.

One leg:
```xml
<Response>
  <Connect>
    <Stream url="wss://edge.groundstatefoundry.com/v2/twilio">
      <Parameter name="product" value="nearfield"/>
      <Parameter name="key" value="KEY"/>
    </Stream>
  </Connect>
</Response>
```
Two legs: the customer's call gets this TwiML; the agent's call (for example one you place with the REST API) gets
the same with `leg` = `agent`:
```xml
<Response><Connect><Stream url="wss://edge.groundstatefoundry.com/v2/twilio">
  <Parameter name="product" value="translate"/>
  <Parameter name="session" value="{CallSid of the customer call}"/>
  <Parameter name="leg" value="customer"/>
  <Parameter name="legs" value="agent:en,customer:es"/>
  <Parameter name="key" value="KEY"/>
</Stream></Connect></Response>
```
Test: put the one-leg TwiML with `product=echo` in a TwiML Bin, set it as a phone number's voice handler, call it.
Verify: you hear yourself.

### 5.2 Telnyx (media streaming, bidirectional RTP)

Status: simulator-tested; no real Telnyx run yet. Set `stream_bidirectional_mode` to `rtp` (the default, `mp3`, can't
carry live audio) and `stream_bidirectional_codec` to the call's codec. Prefer `PCMU`/`PCMA`. Telnyx reuses the
URL on its automatic reconnects, so the URL credential must last the call: the API key, or a call-length token.

Call Control:
```bash
curl -X POST https://api.telnyx.com/v2/calls/$CALL_CONTROL_ID/actions/streaming_start \
  -H "Authorization: Bearer $TELNYX_API_KEY" -H "Content-Type: application/json" -d '{
  "stream_url": "wss://edge.groundstatefoundry.com/v2/telnyx?product=nearfield&key=KEY",
  "stream_track": "inbound_track",
  "stream_bidirectional_mode": "rtp",
  "stream_bidirectional_codec": "PCMU",
  "stream_bidirectional_target_legs": "self"
}'
```
TeXML:
```xml
<Response><Start>
  <Stream url="wss://edge.groundstatefoundry.com/v2/telnyx?product=nearfield&amp;key=KEY" track="inbound_track"
          bidirectionalMode="rtp" bidirectionalCodec="PCMU" bidirectionalSamplingRate="8000"/>
</Start></Response>
```
Two legs: run `streaming_start` on each call with `&session=<id>&leg=agent` / `&leg=customer`.
Test: answer an inbound call, run `streaming_start` with `product=echo`. Verify: you hear yourself, and Telnyx reports
the stream as started without a failure webhook.

### 5.3 Plivo (Audio Streams, bidirectional)

Status: simulator-tested; no real Plivo run yet. `extraHeaders` allows only letters and digits in values, so the key
goes in the URL query. Set `contentType` explicitly. Plivo has no stop event: the socket just closes.

```xml
<Response>
  <Stream bidirectional="true" keepCallAlive="true" contentType="audio/x-l16;rate=16000"
          extraHeaders="product=nearfield">wss://edge.groundstatefoundry.com/v2/plivo?key=KEY</Stream>
</Response>
```
Two legs: `extraHeaders="product=accent;session=<id>;leg=customer"` on one call, `...;leg=agent` on the other (or put
them in the URL query). `audio/x-mulaw;rate=8000` works too.
Test: return this XML with `product=echo` from your answer URL and call the number. Verify: you hear yourself.

### 5.4 Vonage (Voice API WebSocket)

Status: simulator-tested; no real Vonage run yet. NCCO `headers` arrive in the first message, so the parameters go
there; the key goes in `authorization`. Send exact 20 ms frames.

```json
[{"action": "connect",
  "endpoint": [{"type": "websocket",
    "uri": "wss://edge.groundstatefoundry.com/v2/vonage",
    "content-type": "audio/l16;rate=16000",
    "headers": {"product": "nearfield", "session": "<conversation id>", "leg": "in"},
    "authorization": {"type": "custom", "value": "Bearer KEY"}}]}]
```
The WebSocket joins the Vonage conversation and everything in it hears what it plays. For "the caller hears their
own processed voice", connect only the caller's leg to it. Two legs: one WebSocket per call leg, each in its own
conversation, same `session`, `leg` agent / customer.
Test: answer with this NCCO and `product=echo`. Verify: you hear yourself.

### 5.5 Exotel (Voicebot applet)

Status: simulator-tested; no real Exotel run yet. Exotel allows at most 3 query parameters, so parameters go in the
path and the key in basic auth. Use `sample-rate=16000`: Exotel's minimum return chunk is 100 ms at 16 kHz but 200 ms
at 8 kHz.

App Bazaar → your flow → **Voicebot** applet → URL:
```
wss://gsf:KEY@edge.groundstatefoundry.com/v2/exotel/product=nearfield?sample-rate=16000
wss://gsf:KEY@edge.groundstatefoundry.com/v2/exotel/product=accent/session=<id>/leg=customer?sample-rate=16000
```
Exotel's dynamic URL (an https endpoint returning `{"url":"wss://..."}`) can fill in the session id per call. Set the
next applet to what should happen when the stream ends.
Test: a flow with the Voicebot applet and `product=echo`, call its number. Verify: you hear yourself.

### 5.6 Asterisk: WebSocket channel (Asterisk 20.16+ / 21.11+ / 22.6+ / 23+)

Status: tested in our lab on a real Asterisk 22.12, including 10-minute calls with no drift. Asterisk connects out
to us.

`websocket_client.conf`:
```ini
[gsf]
type = websocket_client
uri = wss://edge.groundstatefoundry.com/v2/asterisk
protocols = media
connection_type = per_call_config
username = gsf
password = KEY
```
Dialplan:
```
; one leg: the caller hears their processed voice
exten => 500,1,Dial(WebSocket/gsf/c(slin16)v(product=nearfield))
; two legs: each call dials its own WebSocket with the same session id
exten => 510,1,Dial(WebSocket/gsf/c(slin16)v(product=accent,session=${UNIQUEID},leg=customer))
exten => 511,1,Dial(WebSocket/gsf/c(slin16)v(product=accent,session=${GSF_SESSION},leg=agent))
```
Wrap `v()` values that contain commas with `${URIENCODE(...)}`, e.g. `legs=agent%2Ccustomer`. JSON mark/flush
control needs 20.18+ / 22.8+.
Test: `module reload res_websocket_client.so`, `dialplan reload`, then call 500 with `product=echo`.
Verify: you hear yourself; `core show channels` shows the `WebSocket/gsf` channel while you talk.

### 5.7 Asterisk: AudioSocket (any Asterisk 18+) — ON REQUEST

**On request (email hello@groundstatefoundry.com), not self-serve:** AudioSocket needs a fixed TCP address, which the
public host doesn't offer yet. We set it up with you. If you have Asterisk 20.16+ / 21.11+ / 22.6+ / 23+, use the
WebSocket channel (5.6) instead: it is live.

Status: tested in our lab on a real Asterisk 22.12. AudioSocket carries only a UUID, so first bind a UUID to your parameters
(valid 5 minutes), then connect. Needs `func_curl`, and outbound TCP to port 9092 from your Asterisk.

```
exten => 520,1,Answer()
 same => n,Set(GSF=${CURL(https://edge.groundstatefoundry.com/v2/audiosocket/bind?product=nearfield&format=text&key=KEY)})
 same => n,AudioSocket(${GSF},edge.groundstatefoundry.com:9092)
; 16 kHz, with the channel driver:
exten => 521,1,Set(GSF=${CURL(https://edge.groundstatefoundry.com/v2/audiosocket/bind?product=nearfield&format=text&key=KEY)})
 same => n,Dial(AudioSocket/edge.groundstatefoundry.com:9092/${GSF}/c(slin16))
```
Two legs: add `&session=<id>&leg=customer` (and `&leg=agent` on the other call); add `&legs=agent%2Ccustomer` (or
`agent:en%2Ccustomer:es` for translate) on the first one. The `AudioSocket()` application is always 8 kHz; use the
channel driver for 16 kHz.
Test: call 520 with `product=echo`. Verify: `GSF` holds a UUID (if it is empty, the bind failed: check the key); you
hear yourself.

### 5.8 FreeSWITCH (mod_audio_fork, binary stream mode)

Status: tested in our lab on a real FreeSWITCH 1.10.12 with mod_audio_fork, including 10 minutes with no drift. Use
mod_audio_fork (maintained fork: github.com/W1ck3dZA/mod_audio_fork; pin a commit) in **binary stream mode**, which is
the trailing `true true <rate>`. Its JSON mode and the free mod_audio_stream can't play live audio back (the commercial
mod_audio_stream can, with `&out=stream_json`). The rate isn't sent in-band, so the URL carries `rate=`.

```
uuid_audio_fork <uuid> start wss://edge.groundstatefoundry.com/v2/freeswitch?rate=16000&product=nearfield&key=KEY mono 16k gsf {} true true 16000
```
Dialplan:
```xml
<action application="set" data="api_on_answer=uuid_audio_fork ${uuid} start wss://edge.groundstatefoundry.com/v2/freeswitch?rate=16000&amp;product=nearfield&amp;key=KEY mono 16k gsf {} true true 16000"/>
```
Two legs: start one fork on each channel with `&session=<id>&leg=agent` / `&leg=customer`.
- The first `start` right after answer sometimes returns `-ERR`: if it does, **retry once after 0.5 s**.
- The channel must be writing audio (bridged, or playing something) for the returned audio to be heard. A real
  bridged call is; a parked test channel isn't (play `silence_stream://-1` on it).
Test: `fs_cli`, call an extension that answers and plays `silence_stream://-1`, run the command with `product=echo`.
Verify: it returns `+OK`; you hear yourself.

### 5.9 Pipecat

Status: v2 from Pipecat is live. Our `pipecat-gsf` processor was tested in our lab in Pipecat 1.18 pipelines; it is
not on PyPI yet, so ask for it (hello@groundstatefoundry.com), or write your own processor against v2 (below).

```python
from pipecat_gsf import GSFProcessor
pipeline = Pipeline([transport.input(),
                     GSFProcessor(url="wss://edge.groundstatefoundry.com/v2/stream", api_key=KEY, product="nearfield"),   # caller audio
                     stt, llm, tts,
                     GSFProcessor(url="wss://edge.groundstatefoundry.com/v2/stream", api_key=KEY, product="antflash-us",
                                  direction="output"),                                                                       # bot voice
                     transport.output()])
```
Single-leg products. It fails open (audio passes through) if the service is unreachable or the session ends. In
output mode it paces the TTS audio to real time and starts a fresh session on an interruption.
Test: put `product="echo"` in the input processor and talk to the bot. Verify: the bot still hears you (STT
transcripts look normal), then switch to `nearfield`.

Your own processor: a `FrameProcessor` that opens a v2 session (section 4) with `format` set to the pipeline's
sample rate and `pcm16`, sends each `InputAudioRawFrame`'s audio as a binary frame with leg byte 0, and pushes the
audio that comes back downstream in its place. Pass audio through unchanged if the session fails or ends.

## 6. SIP extension on your PBX (ON REQUEST)

**On request (email hello@groundstatefoundry.com), not self-serve.** The SIP service and its API (`/v2/sip/*`,
`/v2/calls`) are not deployed on the public host: we set it up with you. The steps below show how it works.

We register as an extension on your PBX, like a desk phone. Your PBX routes calls to it.

Modes:

| mode | what happens | products |
|---|---|---|
| `answer` | we answer calls to the extension; the caller is one leg | `lisn` (`options.agent_id`), or a model |
| `middle` | a call to the extension → we dial `options.forward_to` on your PBX → both legs through one session. Route a queue or DID: "queue X → our extension → we dial the agent" | `accent`, `translate` |
| `process` | like middle, one product: we dial `options.forward_to`; the forwarded party hears the caller processed, and the caller hears them as is | a model |

Steps:
1. On the PBX, create a SIP extension (user + password) for us. Route the calls to it (a DID, a queue step, or an IVR
   option).
2. Register it with us:
   ```bash
   curl -s -X POST https://edge.groundstatefoundry.com/v2/sip/extensions -H "Authorization: Bearer $GSF_API_KEY" \
     -H 'content-type: application/json' -d '{
     "host":"pbx.example.com","port":5060,"transport":"udp","username":"2000","password":"<extension password>",
     "product":"translate","mode":"middle",
     "options":{"forward_to":"600","legs":[{"id":"agent","lang":"en"},{"id":"customer"}]}}'
   curl -s https://edge.groundstatefoundry.com/v2/sip/extensions/<id> -H "Authorization: Bearer $GSF_API_KEY"   # status
   ```
   `status` goes `registering` → `registered`; `rejected` = wrong user or password. `host` must be a public address.
   `transport`: `udp` or `tcp`. `PATCH` changes fields; `DELETE` unregisters. Passwords are stored encrypted and never
   returned.
3. Open your firewall for SIP (5060) and RTP (UDP 10000-10999) from our addresses. The source address
   can change when the service restarts: either allow any source on the SIP port (digest auth protects it) or ask us
   for a fixed address.
4. Outbound calls (for example Lisn calling out):
   ```bash
   curl -s -X POST https://edge.groundstatefoundry.com/v2/calls -H "Authorization: Bearer $GSF_API_KEY" \
     -H 'content-type: application/json' -d '{"to":"1002","via":"sip:<extension id>","product":"echo"}'
   curl -s https://edge.groundstatefoundry.com/v2/calls/<call id> -H "Authorization: Bearer $GSF_API_KEY"
   ```
   `via` may also be `twilio`, `telnyx`, `plivo` or `exotel` with your own carrier account, stored first with
   `PUT /v2/carriers/<provider>` (Twilio: `account_sid`, `from`, `auth_token`; Telnyx: `connection_id`, `from`,
   `api_key`; Plivo: `auth_id`, `from`, `auth_token`; Exotel: `sid`, `subdomain`, `caller_id`, `app_id`, `api_token`).
   Real carrier runs are not done yet.

Test: register with `"product":"echo","mode":"answer"`, call the extension from a desk phone. Verify: you hear
yourself. Then `"mode":"middle","options":{"forward_to":"<a second phone>"}` with `echo`: the second phone rings, and
each phone hears the other. DTMF passes through.

Tested in our lab on a real Asterisk 22 PBX: registration, answer and middle mode, PCMU/PCMA/G.722/Opus from the phones, DTMF,
5 concurrent calls, 10-minute calls with 10 ms drift, PBX and service restarts. Known issues: an outbound call can
show as answered for up to 30 s after the far end hangs up (being fixed; billing stops with the audio). Lisn on the
phone hasn't been run with a live agent yet, and Lisn can't transfer a SIP call yet.

## 6b. Browser extension for web-based contact centres (ON REQUEST)

**On request (email hello@groundstatefoundry.com), not self-serve:** we share the package with your account.

A Chrome extension for agents whose softphone runs in the browser. On the sites you switch on, it replaces the agent's
microphone on the call with the processed stream (`nearfield`, `accent`, `translate`), and for `translate` it also
plays the translation of the customer to the agent. If the service is unreachable or slow, the call goes on with the
agent's own microphone and the customer's own voice: the agent is never silenced.

Install (on request; the package is shared with your account, not on the Chrome Web Store yet):
1. chrome://extensions → Developer mode → Load unpacked → pick the unzipped folder.
2. Toolbar button → Settings: API key, service address `wss://edge.groundstatefoundry.com`, product, languages →
   Test connection.
3. Open the web phone → toolbar button → "Use on this site" → reload the page. A softphone inside a cross-origin
   iframe needs that iframe's origin switched on too.

Test: with product `nearfield`, call a colleague from the web phone with a radio playing near the agent. Verify: the
popup shows "Connected · about N ms added" and the badge shows ON during the call; the colleague hears the agent and
no radio; switching the extension off mid-call goes back to the raw microphone with no gap. For `translate`, the agent
hears the customer's words in the agent's language over the customer's own voice, turned down.

Notes: one session per agent tab on a call (counts against the stream cap). Use headsets: on open speakers some of the
translation can leak back to the customer. Switching to `translate` mid-call starts tapping the customer's audio from
the next call.

## 7. Lisn, AI agents (LIVE)

Lisn is live and has its own skills and its own sign-up (an email sign-in at `https://core.groundstatefoundry.com`,
not the `gsf_` key from this skill). Fetch the one that fits and follow it:

- **AI agents built from a flow: https://my.groundstatefoundry.com/skill/flows.** One agent, one JSON flow, serves
  phone calls, website chat and web voice: greetings said word for word, questions in order, read-backs, your own
  APIs as HTTP tools, transfer to a person, a report to your server when the conversation ends, simulated test calls.
  Use this for any Lisn agent on the phone.
- **Quick website chat assistant install: https://my.groundstatefoundry.com/skill.** One installer command, no flow to
  design: it reads the site, creates the assistant and adds the script tag. The tag carries the agent's id:
  ```html
  <script src="https://my.groundstatefoundry.com/widget-v2.js" data-agent="AGENT_ID" async></script>
  ```
- **A Lisn agent on your own phone system through this API** (platform adapters, v2 protocol or the SIP extension,
  section 7.1): sessions with `product=lisn` are refused (`early_access_required`, WebSocket close 4403) until we
  switch it on for your account: write to hello@groundstatefoundry.com. It is billed per minute of call while the
  session is open.

### 7.1 Connect a call to your Lisn agent

1. **Link the agent to your API key, once.** A Lisn agent belongs to your Lisn account, so prove it is yours with an
   API key of that Lisn account (Lisn: Settings > API keys, `mk_...`). We use that key for this one check and never
   store it.
   ```bash
   curl -s -X POST https://edge.groundstatefoundry.com/v2/lisn/agents -H "Authorization: Bearer $GSF_API_KEY" \
     -H 'content-type: application/json' -d '{"agent_id":"AGENT_ID","lisn_key":"'"$LISN_API_KEY"'"}'
   # -> {"agent_id":"AGENT_ID","name":"Front desk","linked":1765...}
   curl -s https://edge.groundstatefoundry.com/v2/lisn/agents -H "Authorization: Bearer $GSF_API_KEY"   # list
   curl -s -X DELETE https://edge.groundstatefoundry.com/v2/lisn/agents/AGENT_ID -H "Authorization: Bearer $GSF_API_KEY"
   ```
   A session for an agent that is not linked to the key's account is refused with `auth`.
2. **Send the call.** Any route works; the call is one leg (the caller), and the caller hears the agent:
   - a platform adapter (section 5) with `product=lisn` and `agent_id=AGENT_ID`, e.g. Twilio:
     ```xml
     <Response>
       <Connect>
         <Stream url="wss://edge.groundstatefoundry.com/v2/twilio">
           <Parameter name="product" value="lisn"/>
           <Parameter name="agent_id" value="AGENT_ID"/>
           <Parameter name="token" value="TOKEN"/>
           <Parameter name="options" value='{"call":{"from":"{{From}}","to":"{{To}}"},"params":{"firstName":"Asha"}}'/>
         </Stream>
       </Connect>
       <Dial>+15550001234</Dial>   <!-- optional: what runs after the agent hangs up or the transfer, see 7.2 -->
     </Response>
     ```
   - the v2 protocol (section 4): `{"type":"start","product":"lisn","legs":[{"id":"caller"}],"format":{"encoding":"ulaw","rate":8000},"options":{"agent_id":"AGENT_ID"}}`
   - a SIP extension in `answer` mode (section 6): `"product":"lisn","mode":"answer","options":{"agent_id":"AGENT_ID"}`.
   Options: `agent_id` (required); `call` = `{from, to, direction: "inbound"|"outbound", callUUID}` (what the agent
   is told about the call; `callUUID` is your own id, kept for your records); `params` = extra fields the agent can
   use, e.g. `{"firstName":"Asha"}`; `events_url` = an https URL we POST call events to (7.2).
3. **What happens on the call.** The agent greets the caller, listens and answers. When the caller talks over it,
   the agent stops talking (we send audio only just ahead of real time, and tell your platform to drop what it
   holds when needed). DTMF digits reach the agent. When the agent ends the call, we close the stream (SIP: we hang
   up). When the caller hangs up, the agent's call ends too.

Test it: `GSF_TOKEN=... python gsf_call_test.py --product lisn --options '{"agent_id":"AGENT_ID"}'` or a real call
through your platform; you should hear the agent's greeting within about a second.

### 7.2 Transfer to a person

Turn on transfer in the agent's settings in Lisn and set the number (or SIP address) of the person or queue. When
the caller asks for a person, the agent says one line ("connecting you now") and we hand the call over:

| route | what we do |
|---|---|
| SIP extension (section 6) | a SIP REFER on the caller's call to your PBX (blind transfer: your PBX rings the number and drops us). With `"options":{"transfer_mode":"bridge"}`, or if your PBX refuses the REFER, we dial the number through your PBX instead and connect the caller to it ourselves (the agent leaves the call). If nobody answers, the caller stays with the agent. |
| Twilio, Telnyx, Plivo with your account stored (`PUT /v2/carriers/<provider>`, section 6) | we move the call with your account's API: Twilio updates the call to `<Dial>` the number; Telnyx transfers the call; Plivo transfers it to a `<Dial>`. The stream to us ends. |
| any other route | you get a `transfer` event and act on it yourself |

The event (v2 clients receive it on the WebSocket; with `options.events_url` it is also POSTed there as JSON):
```json
{"type":"transfer","leg":"caller","to":"+15550001234","reason":"caller asked for a person","session":"s_..."}
```
To act on it yourself: with Twilio, update the call (`POST /2010-04-01/Accounts/{AccountSid}/Calls/{CallSid}.json`
with `Twiml=<Response><Dial>+15550001234</Dial></Response>`), or end the stream and let the `<Dial>` after
`<Connect>` run; with Vonage, transfer the call to an NCCO with a `connect` action; with Exotel, end the Voicebot
applet so the flow goes on to your Connect applet; with Asterisk or FreeSWITCH, redirect or transfer the channel
from your dialplan or ARI/ESL app. Put a secret of your own in `events_url` (e.g. `?secret=...`) and check it.

## 8. Formats, latency and limits

- **Formats (v2):** `pcm16`, `ulaw`, `alaw` at 8, 16, 24 or 48 kHz, the same both ways; we convert to and from each
  model's rate. Each adapter's platform formats are in its section.
- **Model delay** (reported as `algo_ms` in `ready`): Nearfield ~50 ms, Audio Upscaler ~45 ms, Ant Flash ~0.45 s.
  Network comes on top: the models run in Mumbai.
- **Added by the route** (measured in our lab): adapters on a real Asterisk 15-50 ms; SIP extension about 40 ms; browser
  extension about 75-105 ms.
- **Call Translate:** the first translated audio of a sentence arrives about 1.5-2 s after the speaker starts (about
  3 s at the slow end). In our lab tests, 97% of 206 sentences were judged faithful; spoken digits are the most common miss,
  so have people read numbers back.
- **Always send the agent's language** (`lang` on the `agent` leg). The customer's is detected if you leave it out,
  but nothing can be translated into a language nobody has spoken yet: without both, the agent's greeting reaches the
  customer only after the customer has spoken (about 6-10 s late). The first one or two sentences of a leg without
  `lang` arrive late, not lost.
- **Hindi and Urdu: pass a hint.** Spoken, they are very close, and without a hint about 1 in 4 Urdu openers were taken
  for Hindi. Give the leg `"lang_hint":["ur"]` (likely codes) or `"langs":["ur","hi"]` (allowed set; a set of one is
  the same as `lang`). We never switch between them automatically.
- **Stream caps:** each key has a cap on streams at once (`/v1/me`; 2 by default). One session = one stream, whatever
  its legs. Each agent seat on a call is one session, so the cap must cover the number of seats on calls at the same
  time: ask us to raise it. Over the cap: error `stream_limit`.
- **Long calls:** calls over 15 minutes are supported on v2. Tested in our lab: 30-minute Ant Flash sessions with no drift and no
  lost audio, a 15-minute Call Translate call with the same latency at the end as at the start. One v2
  session lasts up to 60 minutes (`reason: "max_duration"`). v1 streams end at 14 minutes.
- **Billing:** per minute, from the same credit as v1: a model costs the same on v2 as on v1, and `echo` costs
  $0.001 per minute. Call Translate is billed for call time while the session is open, not only speech time (section
  9). At zero credit the session ends with `out_of_credit`.
- **Recordings and privacy:** every session is recorded: the audio sent and the audio sent back, per leg, on v1 and v2
  (section 10). Accounts on free credit are always recorded, even with `"store": false`. Once you have bought credit, you can turn
  recording off per session with `"store": false` (v1: in the start message; v2: in `options`, or `&store=false` on
  an adapter URL). We also keep the account's email and a usage log (per stream: product, options, seconds, cost; per
  request: time, endpoint, IP address, client name) for up to 400 days. Data policy: https://groundstatefoundry.com/data-policy

## 9. Prices and more credit

Prices come from the API: `curl https://api.groundstatefoundry.com/v1/models` lists each model, its options and
their prices per minute of audio; that answer is the source of truth. At the time of writing: Ant Flash $0.009,
Audio Upscaler $0.004, Nearfield $0.003; `nf` (Upscaler, Ant Flash) and `up` (Ant Flash) +$0.002 each. The same
prices apply on v1 and v2; `echo` (v2) is $0.001 per minute. The same answer's `sessions` block has the session
products' prices.

**Call Translate:** $0.04 per minute per direction, so a normal two-way call (agent ↔ customer) is **$0.08 per
minute**, flat. Nearfield on both legs is included: on by default, no surcharge. Billed for call time while the session is open, not
only speech time. The $20 sign-up credit covers about 250 minutes of two-way calls. One-way translation (only one
direction billed) is on request: hello@groundstatefoundry.com.

**Live accent conversion on calls (`accent`):** $0.009 per minute of call time, Nearfield included (on by default);
`up` (48 kHz output) +$0.002.

Lisn on the phone has no published price: contact hello@groundstatefoundry.com.

```bash
curl -s -X POST https://api.groundstatefoundry.com/v1/credits/request -H "Authorization: Bearer $GSF_API_KEY" \
  -H 'content-type: application/json' -d '{"amount_usd":500,"company":"Acme","note":"PO 1234"}'
```

We reply by email with an invoice; the credit is added once it is paid. Early access, more streams at once, a fixed SIP
address, on-premises deployment: hello@groundstatefoundry.com.

## 10. Recordings: download and delete

Every session is recorded: what was sent and what was sent back, per leg, as 16-bit PCM WAV (v1: `in.input` at 16 kHz,
`in.output` at the model's output rate; v2: `<leg>.input` and `<leg>.output` at the session's rate). Recordings belong to the
account and are reachable only with its key. **On free credit every session is recorded: `"store": false` has no effect.**
Turning recording off is a paid feature: once you have bought credit, `"store": false` (v1 start message, v2 `options`,
adapter URL `&store=false`) means nothing from that session is kept. Don't send audio you may not have recorded on free
credit. A recording is listed a few seconds after its session ends.

```bash
curl -s https://api.groundstatefoundry.com/v1/recordings -H "Authorization: Bearer $GSF_API_KEY"              # newest first; ?limit=1..200, ?before=<next_before>
curl -s https://api.groundstatefoundry.com/v1/recordings/rec_... -H "Authorization: Bearer $GSF_API_KEY"      # each file with a download link (valid 1 hour)
curl -s -X DELETE https://api.groundstatefoundry.com/v1/recordings/rec_... -H "Authorization: Bearer $GSF_API_KEY"
curl -s -X DELETE https://api.groundstatefoundry.com/v1/recordings -H "Authorization: Bearer $GSF_API_KEY" -H 'content-type: application/json' -d '{"all":true}'
```

A recording: `{"id","source":"api"|"edge","product","options","started","seconds","ended_why","files":[{"name","rate","seconds","bytes","url"?}]}`.
A deleted recording is gone from the API at once and erased for good within 30 days; until then it can be restored on
request. Recordings are kept until deleted or the account is closed. We never sell them; we may use them, anonymised,
to improve our models. Policy: https://groundstatefoundry.com/data-policy

## 11. Saved voices: converted from the first word

Without a saved voice, Ant Flash first learns the talker's voice from about 3 s of their speech, and passes their own
voice through until then (`"ref":1` pieces on v1). Save the voice once and every later session converts from the first
word: make it from a clean 5 to 30 s sample of the talker alone (16-bit PCM WAV, 8 to 48 kHz), or from one of your
recordings (section 10).

```bash
# from a WAV file
curl -s -X POST https://api.groundstatefoundry.com/v1/voices -H "Authorization: Bearer $GSF_API_KEY" -H 'content-type: application/json' \
  -d "{\"name\":\"Agent 12\",\"audio\":\"$(base64 -w0 agent12.wav)\"}"
# from a recording: its input file by default ("file":"agent.input" to pick a leg)
curl -s -X POST https://api.groundstatefoundry.com/v1/voices -H "Authorization: Bearer $GSF_API_KEY" -H 'content-type: application/json' \
  -d '{"name":"Agent 12","from_recording":"rec_..."}'
curl -s https://api.groundstatefoundry.com/v1/voices -H "Authorization: Bearer $GSF_API_KEY"                      # list
curl -s -X DELETE https://api.groundstatefoundry.com/v1/voices/v_... -H "Authorization: Bearer $GSF_API_KEY"
```

The answer: `{"voice_id":"v_...","name","speech_seconds","snr_db",...}`. Use it:
- v1: `{"action":"start","model":"antflash-us","voice_id":"v_..."}` (or `antflash-ar`; one voice works with both)
- v2: `"options":{"voice_id":"v_..."}` with `antflash-us`, `antflash-ar` or `accent` (the agent's voice); adapters:
  `&voice_id=v_...`

Making a voice takes a few seconds (up to ~15 s if the model has to start). It needs at least 3 s of speech; 5 to 10 s of
the talker alone, without background voices, works best. A voice made from someone else's audio, or a wrong
`voice_id`, sounds like that other voice: keep one per talker (up to 200 per account). No extra charge.
