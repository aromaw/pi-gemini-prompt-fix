# pi-gemini-prompt-fix

A minimal, zero-dependency extension for [pi](https://github.com/earendil-works/pi) (`@earendil-works/pi-coding-agent`, tested on 1.5.2) that rewrites the outgoing system prompt only when the active model ID matches `MODEL_ID_PATTERN` (default `/gemini/i`), avoiding upstream HTTP 429 errors when forwarding Gemini requests through AxonHub to Antigravity.

## What it does

On every LLM request (`context_with_system`), if `ctx.model?.id` matches `MODEL_ID_PATTERN`:

1. Replaces `You are a coding assistant running inside pi, a coding agent harness.` with `You are a coding assistant inside pi.`
2. Removes these two lines (by line-start prefix, including newlines) from `<docs>` while keeping the rest of `<docs>`:
   - `- When asked about: extensions (docs/extensions.md`
   - `- Before implementing harness changes`

Non-matching models receive the original system prompt untouched. Switching models mid-session (`/model`, `Ctrl+P`, `pi.setModel()`, or RPC `set_model`) takes effect immediately in both directions without altering persisted session history or dropping sections added by other extensions (e.g. `mcp`).

## Installation

Choose **one** of the two installation methods below (do not use both at the same time):

### Option 1: Install as a Pi package

If you previously placed a standalone copy at `~/.pi/agent/extensions/gemini-prompt.ts`, remove it first so the same extension is not loaded twice:

```bash
rm -f ~/.pi/agent/extensions/gemini-prompt.ts
pi install git:github.com/aromaw/pi-gemini-prompt-fix
```

### Option 2: Single-file global extension

Copy `extensions/gemini-prompt.ts` to `~/.pi/agent/extensions/gemini-prompt.ts`, then run `/reload` inside pi (or restart pi).

## Configuration

Edit the top-level regex constant in `extensions/gemini-prompt.ts` if you want to match different model IDs:

```ts
const MODEL_ID_PATTERN = /gemini/i;
```
