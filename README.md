# Retainr

Retainr is a full-fledged flashcard product for the Cuemath Flashcard Engine assignment. It turns a PDF into a persistent deck, stores the deck in MongoDB, lets a learner revisit older decks, and uses adaptive review scheduling to keep memory fresh over time.

## What It Includes

- PDF upload and text extraction
- Structure-aware chunking before card generation
- Local Ollama support for `qwen2:0.5b`
- Deterministic fallback generation when Ollama is unavailable
- Persistent learner workspace stored in MongoDB
- Dashboard, upload flow, deck library, deck detail, review, and profile screens
- Deck editing, favorites, deletion, and cross-deck review queue
- Spaced repetition review updates with a lightweight SM-2 style scheduler

## Stack

- `Next.js 16` app router
- `MongoDB` + `Mongoose`
- `Tailwind CSS v4`
- `pdf-parse`
- Optional local `Ollama`

## One-Command Docker Setup

Run:

```bash
docker compose up --build
```

That single command does all of the following:

- starts `MongoDB`
- starts `Ollama`
- waits for Ollama to be ready
- pulls `qwen2:0.5b` automatically
- builds the Next.js app container
- starts Retainr on `http://localhost:3000`

No manual environment configuration is required for the Docker path.

## Local Non-Docker Setup

If you want to run the app outside Docker:

1. Copy `.env.example` to `.env.local`
2. Set `MONGODB_URI`
3. Start MongoDB locally or point to MongoDB Atlas
4. Start Ollama and ensure `qwen2:0.5b` is installed
5. Run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables

```bash
MONGODB_URI=mongodb://127.0.0.1:27017/retainr
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen2:0.5b
```

If Ollama is not reachable, Retainr still generates cards using a rule-based fallback so the app remains usable.

## Product Shape

- `/welcome`
  Creates a learner profile and stores a workspace cookie
- `/dashboard`
  Shows deck count, due cards, recent decks, and study momentum
- `/upload`
  Uploads a PDF and generates a persistent deck
- `/library`
  Searchable deck library
- `/decks/[id]`
  Deck detail, source sections, editable cards, and deck stats
- `/review`
  Review queue across all due cards or a specific deck
- `/profile`
  Workspace summary and learner stats

## Core Generation Strategy

The app does not rely entirely on the local model. Instead it:

1. extracts PDF text
2. cleans and chunks it by section
3. detects structure like definitions, examples, lists, and formulas
4. generates candidate cards with deterministic rules
5. optionally asks `qwen2:0.5b` to improve a small number of cards per chunk
6. deduplicates and stores the resulting deck

This keeps the app reliable even with a very small model.

## Verification

These checks pass in the current repo:

```bash
npm run lint
npm run build
```

The `build` script uses webpack because Turbopack hit a sandbox-specific issue in this environment while processing CSS.

## Docker Notes

- App URL: `http://localhost:3000`
- MongoDB URL inside Docker: `mongodb://mongo:27017/retainr`
- Ollama URL inside Docker: `http://ollama:11434`
- The first startup can take longer because Ollama pulls `qwen2:0.5b`
