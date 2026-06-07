# AI Learning Card Generator

A minimal web app that generates 3 AI learning cards for any topic. Cards stream in one at a time over WebSocket — each with a title, key concept, and fun fact.

Built with React, Tailwind, Node.js, WebSocket, and Gemini (OpenAI optional).

Monorepo using **npm workspaces** — `client` and `server` packages linked from the root.

## Prerequisites

- Node.js 18+ (local dev)
- Docker (optional, single-container run)

## Setup

From the project root:

```bash
npm install
```

Environment variables (optional for mock cards, required for real AI):

```bash
cp .env.example .env
```

Place `.env` in the **project root** — the server loads it from there automatically.

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | For Gemini AI | Google Gemini API key (default provider) |
| `OPENAI_API_KEY` | For OpenAI AI | Only if using OpenAI |
| `AI_PROVIDER` | No | `gemini` (default) or `openai` |

Without API keys, mock cards are used so the app still runs.

## Run (local dev)

Start both server and client with one command:

```bash
npm run dev
```

- Client: http://localhost:5173
- Server WebSocket: ws://localhost:8080


## Run with Docker

Build the image (uses multi-stage BuildKit build):

```bash
DOCKER_BUILDKIT=1 docker build -t learning-cards .
```

Run with env vars injected:

```bash
docker run -p 8080:8080 \
  -e GEMINI_API_KEY=your_key_here \
  -e AI_PROVIDER=gemini \
  learning-cards
```

Or use an env file:

```bash
docker run -p 8080:8080 --env-file .env learning-cards
```

Open http://localhost:8080 — frontend and WebSocket both served from the same container on port 8080.


## Test Success mode

1. Make sure the **Success** toggle is selected (green)
2. Enter a topic (e.g. "Photosynthesis")
3. Click **Generate**
4. Watch card 1 skeleton appear, then fill in
5. Card 2 skeleton, then fills in
6. Card 3 skeleton, then fills in
7. "All cards ready!" appears at the end

## Test Failure mode and Retry

1. Click the **Failure** toggle (red)
2. Enter a topic and click **Generate**
3. Cards 1 and 2 generate normally
4. Card 3 shows a loading skeleton, then an **error message**
5. Cards 1 and 2 stay visible and unchanged
6. Click **Retry** on the failed card 3
7. Card 3 regenerates and succeeds
8. "All cards ready!" appears — cards 1 and 2 still untouched

Retry uses the **same WebSocket connection** opened during Generate (not a new one).

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React + Vite + Tailwind CSS |
| Backend | Node.js + WebSocket (`ws`) |
| AI | Google Gemini (default), OpenAI (optional) |
| Real-time | WebSocket streaming |
| Monorepo | npm workspaces |
| Deploy | Docker multi-stage (frontend + backend in one image) |

## WebSocket architecture

### Overview

```
  +------+     +--------------+     WebSocket      +-------------+     +------------+
  | User | --> | React Client | <----------------> | Node Server | --> | Gemini API |
  +------+     +--------------+                    +-------------+     +------------+
                                                        |
                                                        +--> OpenAI (optional)
```

The client never polls REST. One WebSocket session handles the full generate (and retry) flow.

### Success flow

```
User          React Client       Node Server        Gemini
 |                 |                  |               |
 |-- topic + Gen ->|                  |               |
 |                 |--- WS connect -->|               |
 |                 |-- generate ----->|               |
 |                 |                  |               |
 |                 |<- card_loading --|  (card 0)     |
 |<- skeleton -----|                  |               |
 |                 |                  |-- generate -->|
 |                 |                  |<- card data --|
 |                 |<- card_ready ----|               |
 |<- typewriter ---|                  |               |
 |                 |                  |               |
 |                 |    ... repeat for card 1, 2 .... |
 |                 |                  |               |
 |                 |<- all_done ------|               |
 |<- all ready ----|                  |               |
```

**Step by step**

1. User clicks **Generate** → client opens one WebSocket connection
2. Client sends `{ action: "generate", topic, mode }`
3. Server loops cards 0–2: sends `card_loading`, calls AI, then `card_ready`
4. Client shows a skeleton per card, then types content in with a writing effect
5. After card 3, server sends `all_done`

### Retry flow (same connection)

```
User          React Client       Node Server
 |                 |                  |
 |                 |<- card_error ----|  (card 3 failed, cards 1+2 OK)
 |<- error on -----|                  |
 |   card 3 only   |                  |
 |                 |                  |
 |-- click Retry ->|                  |
 |                 |-- retry -------->|  (SAME WebSocket, not new)
 |                 |<- card_loading --|
 |                 |<- card_ready ----|
 |                 |<- all_done ------|
 |<- card 3 OK ----|                  |
```

**Retry** reuses the connection opened during Generate. The client sends `{ action: "retry", cardIndex: 2, topic }` — the server only regenerates card 3. Cards 1 and 2 are not touched.

## Error handling

**Failure mode** (UI toggle) simulates card 3 failing mid-generation: cards 1 and 2 complete normally, then the server sends `card_error` for index 2 only. Cards 1 and 2 stay on screen; the app does not crash.

**Retry** on the failed card sends a retry message over the open WebSocket. The server regenerates card 3, sends `card_ready`, then `all_done`. Cards 1 and 2 are left unchanged.

If a real AI call fails (bad response, API error), the server catches it and sends `card_error` for that card only — same per-card recovery, no full-app failure.
