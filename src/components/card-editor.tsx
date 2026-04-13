"use client";

import { useState } from "react";

type CardEditorProps = {
  card: {
    _id: string;
    question: string;
    answer: string;
    difficulty: "easy" | "medium" | "hard";
    sourceHeading: string;
    isFavorite: boolean;
  };
};

export function CardEditor({ card }: CardEditorProps) {
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState(card.question);
  const [answer, setAnswer] = useState(card.answer);
  const [saving, setSaving] = useState(false);
  const [favorite, setFavorite] = useState(card.isFavorite);

  async function saveCard() {
    setSaving(true);

    const response = await fetch(`/api/cards/${card._id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ question, answer, isFavorite: favorite }),
    });

    if (response.ok) {
      setEditing(false);
    }

    setSaving(false);
  }

  async function toggleFavorite() {
    const nextValue = !favorite;
    setFavorite(nextValue);

    await fetch(`/api/cards/${card._id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ isFavorite: nextValue }),
    });
  }

  return (
    <article className="min-w-0 rounded-[1.5rem] border border-[var(--border)] bg-white/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
            {card.sourceHeading || "Source section"}
          </p>
          <p className="mt-2 text-xs font-medium uppercase tracking-[0.18em] text-[var(--accent)]">
            {card.difficulty}
          </p>
          <p className="mt-3 line-clamp-2 text-lg font-semibold break-words">{question}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setOpen((value) => !value)}
            className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-medium transition hover:bg-[var(--card-strong)]"
          >
            {open ? "Close" : "Open"}
          </button>
          <button
            onClick={toggleFavorite}
            className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-medium transition hover:bg-[var(--card-strong)]"
          >
            {favorite ? "Unfavorite" : "Favorite"}
          </button>
          <button
            onClick={() => setEditing((value) => !value)}
            className="rounded-xl border border-[var(--border)] px-3 py-2 text-sm font-medium transition hover:bg-[var(--card-strong)]"
          >
            {editing ? "Cancel" : "Edit"}
          </button>
        </div>
      </div>

      {open && editing ? (
        <div className="mt-4 space-y-3">
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            className="min-h-[96px] w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 outline-none"
          />
          <textarea
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            className="min-h-[120px] w-full rounded-2xl border border-[var(--border)] bg-white px-4 py-3 outline-none"
          />
          <button
            onClick={saveCard}
            disabled={saving}
            className="rounded-2xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save card"}
          </button>
        </div>
      ) : open ? (
        <div className="mt-4 space-y-4">
          <div>
            <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
              Question
            </p>
            <p className="mt-2 text-lg font-semibold break-words">{question}</p>
          </div>
          <div>
            <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
              Answer
            </p>
            <p className="mt-2 leading-7 text-[var(--muted-foreground)] break-words">{answer}</p>
          </div>
        </div>
      ) : (
        <p className="fine-print mt-4">Open this card to inspect the full answer or edit it.</p>
      )}
    </article>
  );
}
