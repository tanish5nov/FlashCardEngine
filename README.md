# Retainr

Retainr is a PDF-to-learning workspace built for the Cuemath Flashcard Engine assignment. Instead of treating flashcard generation as a one-time output, the app turns uploaded study material into a persistent deck library that can be reviewed, edited, tested, and revisited over time.

In the demo flow, a learner can upload a PDF such as a chapter on quadratic equations, generate a structured deck, inspect where the cards came from, refine the generated content, review due cards with adaptive scheduling, create timed tests, and track overall study consistency from a profile page.

## What I Built

The product includes:

- PDF upload and text extraction
- Structure-aware source chunking before card generation
- Persistent learner workspace stored in MongoDB
- Deck library with search and deck detail pages
- Editable flashcards with favorites
- Adaptive review using lightweight spaced repetition logic
- Timed tests generated from one or more decks
- Learner analytics including summaries, activity heatmap, and recent test activity
- Optional local LLM enhancement through Ollama with deterministic fallback behavior

## Why I Made These Choices

I wanted the project to feel like a complete learning product rather than a single upload utility. A lot of flashcard tools stop at generation, but the more valuable part of learning is what happens afterward: review, repetition, testing, and progress tracking.

That led to three main design choices:

- Persistent workspace over one-shot output:
  Decks, cards, review state, and tests are all stored so the learner can return to material later.
- Reliable generation over model dependence:
  The app can use Ollama with `qwen2:0.5b`, but it also has deterministic fallback logic so core functionality does not disappear when a model is unavailable.
- Full-stack product in one codebase:
  I used Next.js App Router so routes, server logic, and UI could live together cleanly without introducing unnecessary infrastructure complexity.

## Tech Stack

- `Next.js 16` with App Router
- `React 19`
- `TypeScript`
- `Tailwind CSS v4`
- `MongoDB` with `Mongoose`
- `pdfjs-dist` for PDF text extraction
- Optional `Ollama` integration using `qwen2:0.5b`
- `Zod` for request validation

During development, I also used Claude as an AI coding assistant to speed up implementation and iteration.

## Product Flow

- `/welcome`
  Creates or restores a lightweight learner workspace
- `/dashboard`
  Shows deck counts, due cards, recent decks, and study momentum
- `/upload`
  Uploads a PDF and generates a deck
- `/library`
  Stores all created decks with search support
- `/decks/[id]`
  Shows deck stats, source sections, revision notes, and editable cards
- `/review`
  Runs the due-card review queue with adaptive scheduling updates
- `/tests`
  Builds timed tests from one or more decks
- `/tests/[id]`
  Runs or reviews a test and shows grading results
- `/profile`
  Summarizes learner activity and consistency

## Core Generation Strategy

The generation pipeline is intentionally hybrid:

1. extract readable text from the PDF
2. normalize and split it into structured sections
3. identify concepts, definitions, examples, lists, and formulas
4. generate candidate cards with deterministic rules
5. optionally ask Ollama to improve a small number of cards
6. deduplicate and store the resulting deck

This makes the app more reliable than a model-only workflow while still allowing LLM-assisted improvements.

## Local Setup

### Option 1: Docker

Run:

```bash
docker compose up --build
```

This setup:

- starts MongoDB
- starts Ollama
- pulls `qwen2:0.5b`
- builds the Next.js app
- serves the app on `http://localhost:3000`

### Option 2: Run Without Docker

1. Copy `.env.example` to `.env.local`
2. Set `MONGODB_URI`
3. Start MongoDB locally or use MongoDB Atlas
4. Start Ollama and ensure `qwen2:0.5b` is available
5. Install dependencies and run the app:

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

If Ollama is unavailable, Retainr still works using fallback generation and fallback grading logic.

## Verification

These checks pass in the current repo:

```bash
npm run lint
npm run build
```

The build uses webpack in this repo configuration.

## What I'd Improve With More Time

If I had more time, I would focus on three areas:

- Better generation quality:
  improve chunking, card specificity, semantic deduplication, and answer grading quality
- More production-ready model serving:
  separate inference more cleanly from the main app and support a stronger hosted LLM setup
- Stronger learner workflow:
  add richer review modes, stronger analytics, better card editing UX, and more robust authentication than the current lightweight workspace cookie model

## Notes

- App URL in Docker: `http://localhost:3000`
- MongoDB URL inside Docker: `mongodb://mongo:27017/retainr`
- Ollama URL inside Docker: `http://ollama:11434`
- The first Docker startup may take longer because the model needs to be pulled
