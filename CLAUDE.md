# Crypto Agent — Unified AI Chatbot

## Overview

A web-based crypto chatbot that combines **OKX** and **Binance** on-chain skills to answer natural language queries about token prices, market rankings, smart money flows, and contract security audits. No LLM API needed — uses deterministic keyword-based intent routing.

## Architecture

```
POST /api/chat  →  Intent Router  →  Skill Runner (CLI)  →  Response Formatter  →  Chat UI
                   (router.js)       (binance.js/okx.js)     (formatter.js)
```

- **Frontend**: Vanilla HTML/CSS/JS chat UI at `public/`
- **Backend**: Express.js server at `server/index.js` on port 3000
- **Skills**: Executes CLI binaries via `child_process.execFile()`
  - `bin/binance-skill` → shell script wrapping Binance Web3 public APIs (no auth)
  - `bin/onchainos` → OKX Rust binary (requires API keys in `.env`)

## Project Structure

```
crypto-chatbot/
├── server/
│   ├── index.js          # Express server, /api/chat endpoint
│   ├── router.js         # Intent detection: message → { source, command, args }
│   ├── formatter.js      # JSON → human-readable markdown responses
│   └── skills/
│       ├── binance.js    # Runs bin/binance-skill via child_process
│       └── okx.js        # Runs bin/onchainos via child_process
├── public/
│   ├── index.html        # Chat UI
│   ├── style.css         # Dark glassmorphism theme
│   └── app.js            # Frontend chat logic
├── bin/
│   ├── binance-skill     # Symlink → ../binance-agents/bin/binance-skill
│   └── onchainos         # Symlink → ../okx-agents/bin/onchainos
├── .env                  # OKX credentials (not committed)
└── .env.example          # Template for .env
```

## Setup

```bash
cp .env.example .env      # Fill in OKX API credentials
npm install
npm run dev               # Starts on http://localhost:3000
```

## Key Files

### `server/router.js`
Maps user messages to skill commands using keyword matching. Returns `{ source, command, args, intent, display }`. Chain detection supports BSC (56), ETH (1), Base (8453), Solana (CT_501), X Layer (196).

### `server/skills/binance.js`
Runs `bin/binance-skill` commands. Binance Web3 APIs are **public** — no API keys needed. Supports: `token-search`, `token-price`, `token-audit`, `market-rank`, `meme-rush`, `trading-signal`, `address-info`.

### `server/skills/okx.js`
Runs `bin/onchainos` commands. Requires OKX API keys in `.env`. Supports: `market price`, `market kline`, `swap quote`, etc.

### `server/formatter.js`
Converts raw JSON responses into emoji-formatted markdown text for the chat UI. Each intent has a dedicated formatter.

## Environment Variables

See `.env.example`. Only OKX skills need credentials — Binance Web3 is fully public.

## Supported Queries

| Intent | Example | Source |
|--------|---------|--------|
| Token price | "price of BNB" | Binance |
| Token search | "search for PEPE" | Binance |
| Trending tokens | "trending on BSC" | Binance |
| Smart money | "smart money inflow" | Binance |
| Token audit | "audit 0x1234..." | Binance |
| Meme rankings | "top meme tokens" | Binance |
| Trading signals | "trading signals" | Binance |
| OKX price | "price of OKB" | OKX |

## Dependencies

- `express` — HTTP server
- `dotenv` — Environment variable loading
- No LLM APIs, no database, no external services beyond Binance/OKX public endpoints
