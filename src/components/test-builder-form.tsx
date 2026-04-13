"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";

type DeckOption = {
  id: string;
  title: string;
  totalCards: number;
};

export function TestBuilderForm({ decks }: { decks: DeckOption[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Record<string, { enabled: boolean; count: number }>>(
    () =>
      Object.fromEntries(
        decks.map((deck) => [deck.id, { enabled: false, count: Math.min(5, deck.totalCards) }]),
      ),
  );
  const [title, setTitle] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [deckErrors, setDeckErrors] = useState<Record<string, string>>({});

  const selectedDeckCount = useMemo(
    () => Object.values(selected).filter((entry) => entry.enabled).length,
    [selected],
  );

  const selectedDecks = useMemo(
    () => decks.filter((deck) => selected[deck.id]?.enabled),
    [decks, selected],
  );

  const totalSelectedQuestions = useMemo(
    () => selectedDecks.reduce((sum, deck) => sum + (selected[deck.id]?.count ?? 0), 0),
    [selectedDecks, selected],
  );

  function toggleDeck(id: string) {
    setDeckErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });

    setSelected((current) => ({
      ...current,
      [id]: {
        ...current[id],
        enabled: !current[id].enabled,
      },
    }));
  }

  function updateCount(id: string, value: string) {
    const deck = decks.find((item) => item.id === id);
    if (!deck) {
      return;
    }

    const parsedValue = Number(value);
    const nextCount = Number.isFinite(parsedValue) ? Math.trunc(parsedValue) : 0;

    setDeckErrors((current) => {
      const next = { ...current };

      if (nextCount < 0) {
        next[id] = "Minimum 0 questions should be selected.";
      } else if (nextCount > deck.totalCards) {
        next[id] = `You can't select more than ${deck.totalCards} questions in this deck.`;
      } else {
        delete next[id];
      }

      return next;
    });

    setSelected((current) => ({
      ...current,
      [id]: {
        ...current[id],
        count: nextCount,
      },
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const nextDeckErrors: Record<string, string> = {};

    const payload = {
      title,
      startAt: localDateTimeToIso(startAt),
      endAt: localDateTimeToIso(endAt),
      deckSelections: selectedDecks
        .map((deck) => ({
          deckId: deck.id,
          questionCount: selected[deck.id].count,
        })),
    };

    if (!payload.deckSelections.length) {
      setError("At least one deck should be selected to create a test.");
      return;
    }

    payload.deckSelections.forEach((selection) => {
      const deck = decks.find((item) => item.id === selection.deckId);
      if (!deck) {
        return;
      }

      if (selection.questionCount < 0) {
        nextDeckErrors[deck.id] = "Minimum 0 questions should be selected.";
      } else if (selection.questionCount > deck.totalCards) {
        nextDeckErrors[deck.id] = `You can't select more than ${deck.totalCards} questions in this deck.`;
      }
    });

    if (Object.keys(nextDeckErrors).length) {
      setDeckErrors(nextDeckErrors);
      setError("Fix the selected deck question counts before creating the test.");
      return;
    }

    if (totalSelectedQuestions <= 0) {
      setError("To start a test, at least one question should be selected.");
      return;
    }

    setLoading(true);
    const response = await fetch("/api/tests", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = (await response.json()) as { error?: string; testId?: string };

    if (!response.ok || !result.testId) {
      setError(result.error ?? "Unable to create the test.");
      setLoading(false);
      return;
    }

    router.push(`/tests/${result.testId}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium">Test title</label>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Algebra mixed test"
            className="w-full rounded-2xl border border-[var(--border)] bg-white/75 px-4 py-3 outline-none"
          />
        </div>
        <div className="rounded-2xl bg-[var(--card-strong)] px-4 py-3">
          <p className="fine-print">Selected decks</p>
          <p className="mt-2 text-2xl font-semibold">{selectedDeckCount}</p>
          <p className="fine-print mt-1">{totalSelectedQuestions} questions selected</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-2 block text-sm font-medium">Test start time</label>
          <input
            type="datetime-local"
            value={startAt}
            onChange={(event) => setStartAt(event.target.value)}
            className="w-full rounded-2xl border border-[var(--border)] bg-white/75 px-4 py-3 outline-none"
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium">Test end time</label>
          <input
            type="datetime-local"
            value={endAt}
            onChange={(event) => setEndAt(event.target.value)}
            className="w-full rounded-2xl border border-[var(--border)] bg-white/75 px-4 py-3 outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4">
        {decks.map((deck) => (
          <div
            key={deck.id}
            className="grid gap-3 rounded-[1.5rem] border border-[var(--border)] bg-white/70 p-5 md:grid-cols-[1fr_160px]"
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={selected[deck.id]?.enabled ?? false}
                onChange={() => toggleDeck(deck.id)}
                className="mt-1 size-4 accent-[var(--accent)]"
              />
              <div className="min-w-0">
                <p className="break-words text-lg font-semibold">{deck.title}</p>
                <p className="fine-print mt-1">{deck.totalCards} cards available in this deck</p>
              </div>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium">Questions from this deck</p>
              <input
                type="number"
                min={0}
                max={deck.totalCards}
                value={selected[deck.id]?.count ?? 0}
                onChange={(event) => updateCount(deck.id, event.target.value)}
                disabled={!selected[deck.id]?.enabled}
                className="w-full rounded-2xl border border-[var(--border)] bg-[var(--card-strong)] px-4 py-3 outline-none disabled:cursor-not-allowed disabled:opacity-50"
              />
              <p className="fine-print mt-2">Allowed range: 0 to {deck.totalCards}</p>
              {selected[deck.id]?.enabled && deckErrors[deck.id] ? (
                <p className="mt-2 text-sm text-rose-700">{deckErrors[deck.id]}</p>
              ) : null}
            </div>
          </div>
        ))}
      </div>

      {error ? <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}

      <button
        disabled={loading}
        className="rounded-2xl bg-[var(--accent)] px-5 py-3 font-semibold text-white disabled:opacity-60"
      >
        {loading ? "Creating test..." : "Create test"}
      </button>
    </form>
  );
}

function localDateTimeToIso(value: string) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}
