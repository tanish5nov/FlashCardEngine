"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteDeckButton({ deckId }: { deckId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    const confirmed = window.confirm("Delete this deck and all of its cards?");
    if (!confirmed) {
      return;
    }

    setLoading(true);
    await fetch(`/api/decks/${deckId}`, {
      method: "DELETE",
    });
    router.push("/library");
    router.refresh();
  }

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      className="rounded-2xl border border-rose-200 px-4 py-3 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
    >
      {loading ? "Deleting..." : "Delete deck"}
    </button>
  );
}
