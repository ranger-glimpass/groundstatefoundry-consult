---
name: ground-state-foundry
description: Start here for anything built with Ground State Foundry. Picks the right product skill and links to it - Lisn AI agents (phone calls, website chat and web voice, built from one JSON flow), the quick website chat assistant install, and the real-time voice models and call audio (Nearfield, Audio Upscaler, Ant Flash, live accent conversion and Call Translate on calls, phone-system adapters). Says which sign-up goes with which product.
---

# Ground State Foundry: start here

You are a coding agent. This page is the map: read it, pick the product that fits what the person wants, then fetch
that product's skill and follow it. Each product skill is complete on its own; this page only routes.

Ground State Foundry is a voice AI lab. It makes **Lisn**, AI agents that talk to your customers on the phone, in
website chat and by voice on the web, and real-time **voice models** for calls: Nearfield (keeps only the speaker's
voice), Audio Upscaler (phone audio to 48 kHz), Ant Flash (accent conversion, same voice) and Call Translate
(speech-to-speech translation, 70+ languages).

## Pick the product

| The person wants | Product | Fetch this skill |
|---|---|---|
| An AI agent that answers or places phone calls, chats on their website, or talks by voice on the web; follows a defined flow (greetings, questions, read-backs, their own APIs, transfer to a person, a report when the conversation ends) | **Lisn agents, built from a flow** | https://my.groundstatefoundry.com/skill/flows |
| Just a chat assistant on their website, fast, answering from the site's own content; no flow to design | **Website chat assistant (quick install)** | https://my.groundstatefoundry.com/skill |
| Voice models from their own code (files, a server, an app); live accent conversion or Call Translate on their calls; connecting their phone system (Twilio, Telnyx, Vonage, Exotel, Asterisk, FreeSWITCH, Pipecat, a SIP PBX, a web-based contact centre) | **Voice models and call audio** | https://groundstatefoundry.com/skills.md |

- **One Lisn agent serves all three channels.** The same agent and the same flow answer phone calls, website chat
  and web voice. Build the flow once; don't make a separate agent per channel.
- Chat installed with the quick install and wants more (phone, a defined flow, their own APIs)? Move to the flows
  skill; it is the same Lisn account.
- Not sure? Ask the person one question: "Do you want an AI agent that talks to your customers, or do you want to
  process audio on calls you already have (clean it, convert accents, translate)?" The first is Lisn, the second is
  the voice models.

## Accounts: two separate sign-ups today

Lisn and the voice products do not share accounts, keys or credit yet. Use the sign-up that belongs to the product,
and never send one product's key to the other's API.

| Product | Sign-up | Credential |
|---|---|---|
| Lisn agents (flows) and the website chat install | email sign-in at `https://core.groundstatefoundry.com` (the person presses a button in an email; the skill shows the calls) | Lisn token `mka_...` / Lisn API key `mk_...` |
| Voice models and call audio | email link at `https://api.groundstatefoundry.com/v1/signup` ($20 starter credit) | API key `gsf_...` (`GSF_API_KEY`), short-lived `gst_...` tokens |

The one crossover: putting a Lisn agent on the person's own phone system through the voice API links the agent once
with both keys (voice skill, section 7). Keep every key out of code, committed config and chat logs.

## Rules for every product

- **We never send email, SMS or WhatsApp for you, and never write to your CRM.** When an agent shares a link, books
  something or reports a finished call, it calls the person's own HTTPS endpoints and their code does the work. Ask
  which endpoints exist; never invent URLs.
- **Conversations are recorded.** Voice sessions keep their audio in and out, per leg, in the person's account (list,
  download and delete with `/v1/recordings`, and paid accounts can opt out per session with `"store": false`). Lisn keeps a call's
  recording, transcript and captured values, and a flow can forget a call on request. We never sell recordings.
  Data policy: https://groundstatefoundry.com/data-policy
- **Test before going live.** Voice: run the `echo` product first (you hear yourself back), then switch to the real
  product. Lisn: simulations, tool tests, web test calls and calls from the agent's test numbers are marked as tests
  (`call.test`, header `X-Lisn-Test: true`); have the person's endpoints skip real messages, CRM writes and billing on
  those.
- Ask before running installers or anything that bills the person, and tell them what each step will do.
- Anything not covered, early access, or a custom setup: hello@groundstatefoundry.com

Human-readable version of this page: https://groundstatefoundry.com/skill
