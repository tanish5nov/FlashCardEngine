"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Grade } from "@/lib/review";

type ReviewCard = {
  cardId: string;
  deckId: string;
  question: string;
  answer: string;
  sourceHeading: string;
  dueLabel: string;
};

function pickRandomItem<T>(items: T[]) {
  if (!items.length) {
    return null;
  }

  const seed = new Uint32Array(1);
  crypto.getRandomValues(seed);
  return items[seed[0] % items.length];
}

const grades: Array<{ label: string; value: Grade; tone: string }> = [
  { label: "Again", value: "again", tone: "bg-rose-100 text-rose-700" },
  { label: "Hard", value: "hard", tone: "bg-amber-100 text-amber-700" },
  { label: "Good", value: "good", tone: "bg-emerald-100 text-emerald-700" },
  { label: "Easy", value: "easy", tone: "bg-sky-100 text-sky-700" },
];

export function ReviewSession({ cards }: { cards: ReviewCard[] }) {
  const router = useRouter();
  const [remainingCards, setRemainingCards] = useState(cards);
  const [currentCard, setCurrentCard] = useState<ReviewCard | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [grading, setGrading] = useState(false);
  const [summary, setSummary] = useState({ reviewed: 0, correct: 0 });

  useEffect(() => {
    setRemainingCards(cards);
    setCurrentCard(pickRandomItem(cards));
  }, [cards]);

  const card = currentCard;
  const done = !card;

  const accuracy = useMemo(() => {
    if (!summary.reviewed) {
      return 0;
    }

    return Math.round((summary.correct / summary.reviewed) * 100);
  }, [summary]);

  async function submitGrade(grade: Grade) {
    if (!card) {
      return;
    }

    setGrading(true);

    const response = await fetch("/api/review", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        cardId: card.cardId,
        deckId: card.deckId,
        grade,
      }),
    });

    if (response.ok) {
      setSummary((current) => ({
        reviewed: current.reviewed + 1,
        correct: current.correct + (grade === "again" ? 0 : 1),
      }));
      const nextRemaining = remainingCards.filter((item) => item.cardId !== card.cardId);
      setRemainingCards(nextRemaining);
      setCurrentCard(pickRandomItem(nextRemaining));
      setRevealed(false);
      router.refresh();
    }

    setGrading(false);
  }

  function goToNextQuestion() {
    if (!card) {
      return;
    }

    const available = remainingCards.filter((item) => item.cardId !== card.cardId);
    if (!available.length) {
      return;
    }

    setCurrentCard(pickRandomItem(available));
    setRevealed(false);
  }

  if (done) {
    return (
      <div className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-8 text-center">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
          Session complete
        </p>
        <h2 className="section-title mt-4 text-4xl font-semibold">Memory strengthened.</h2>
        <p className="mt-4 text-lg text-[var(--muted-foreground)]">
          You reviewed {summary.reviewed} cards with {accuracy}% recall.
        </p>
        <button
          onClick={() => router.push("/dashboard")}
          className="mt-8 rounded-2xl bg-[var(--accent)] px-5 py-3 font-semibold text-white"
        >
          Back to dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
            {summary.reviewed + 1} active prompt · {remainingCards.length} cards remaining
          </p>
          <p className="fine-print mt-2">{card.dueLabel}</p>
        </div>
        <div className="rounded-full bg-[var(--accent-soft)] px-4 py-2 text-sm font-semibold text-[var(--accent)]">
          {card.sourceHeading}
        </div>
      </div>

      <article className="rounded-[2rem] border border-[var(--border)] bg-white/75 p-8">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
          Prompt
        </p>
        <h2 className="mt-4 text-3xl font-semibold leading-tight">{card.question}</h2>

        {revealed ? (
          <div className="mt-8 rounded-[1.5rem] bg-[var(--card-strong)] p-5">
            <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
              Answer
            </p>
            <p className="mt-3 text-lg leading-8 text-[var(--muted-foreground)]">{card.answer}</p>
          </div>
        ) : null}
      </article>

      {!revealed ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            onClick={() => setRevealed(true)}
            className="w-full rounded-2xl bg-[var(--foreground)] px-4 py-4 font-semibold text-white"
          >
            Reveal answer
          </button>
          <button
            onClick={goToNextQuestion}
            disabled={remainingCards.length <= 1}
            className="w-full rounded-2xl border border-[var(--border)] bg-white/70 px-4 py-4 font-semibold disabled:opacity-50"
          >
            Next question
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-4">
          {grades.map((grade) => (
            <button
              key={grade.value}
              onClick={() => submitGrade(grade.value)}
              disabled={grading}
              className={`rounded-2xl px-4 py-4 font-semibold ${grade.tone} disabled:opacity-60`}
            >
              {grading ? "Saving..." : grade.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
