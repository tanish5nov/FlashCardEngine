"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function UploadDeckForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Please choose a PDF first.");
      return;
    }

    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.set("title", title);
    formData.set("file", file);

    const response = await fetch("/api/decks/upload", {
      method: "POST",
      body: formData,
    });

    const payload = (await response.json()) as { error?: string; deckId?: string };

    if (!response.ok || !payload.deckId) {
      setError(payload.error ?? "Unable to generate this deck.");
      setLoading(false);
      return;
    }

    router.push(`/decks/${payload.deckId}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="title" className="mb-2 block text-sm font-medium">
          Deck title
        </label>
        <input
          id="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Quadratic Equations Revision"
          className="w-full rounded-2xl border border-[var(--border)] bg-white/75 px-4 py-3 outline-none transition focus:border-[var(--accent)]"
        />
      </div>

      <div>
        <label htmlFor="file" className="mb-2 block text-sm font-medium">
          PDF source
        </label>
        <input
          id="file"
          type="file"
          accept="application/pdf"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="block w-full rounded-2xl border border-dashed border-[var(--border)] bg-white/75 px-4 py-6 text-sm"
        />
      </div>

      {error ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>
      ) : null}

      <button
        disabled={loading}
        className="w-full rounded-2xl bg-[var(--accent)] px-4 py-3 font-semibold text-white transition hover:bg-[var(--accent-strong)] disabled:opacity-60"
      >
        {loading ? "Generating deck..." : "Create deck from PDF"}
      </button>
    </form>
  );
}
