import Link from "next/link";
import { connectToDatabase } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { requireUser } from "@/lib/auth";
import { DeckModel } from "@/models/Deck";

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  await connectToDatabase();

  const query = params.q?.trim() ?? "";
  const decks = await DeckModel.find({
    userId: user._id,
    ...(query ? { title: { $regex: query, $options: "i" } } : {}),
  })
    .sort({ updatedAt: -1 })
    .lean();

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
              Deck library
            </p>
            <h2 className="section-title mt-3 text-4xl font-semibold">Browse, search, and revisit.</h2>
          </div>

          <form className="flex w-full max-w-md gap-3">
            <input
              type="text"
              name="q"
              defaultValue={query}
              placeholder="Search by title or topic"
              className="w-full rounded-2xl border border-[var(--border)] bg-white/75 px-4 py-3 outline-none"
            />
            <button className="rounded-2xl bg-[var(--foreground)] px-5 py-3 font-semibold text-white">
              Search
            </button>
          </form>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {decks.length ? (
          decks.map((deck) => (
            <Link
              href={`/decks/${deck._id}`}
              key={String(deck._id)}
              className="min-w-0 rounded-[1.75rem] border border-[var(--border)] bg-white/70 p-5 transition hover:-translate-y-1"
            >
              <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
                {deck.sourceFileName}
              </p>
              <h3 className="mt-3 break-words text-2xl font-semibold">{deck.title}</h3>
              <p className="fine-print mt-3 min-h-12 break-words">
                {deck.summary || "Generated flashcard deck."}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[var(--card-strong)] p-4">
                  <p className="fine-print">Cards</p>
                  <p className="mt-2 text-2xl font-semibold">{deck.totalCards}</p>
                </div>
                <div className="rounded-2xl bg-[var(--card-strong)] p-4">
                  <p className="fine-print">Due now</p>
                  <p className="mt-2 text-2xl font-semibold">{deck.dueCount}</p>
                </div>
              </div>
              <p className="fine-print mt-4">Updated {formatDate(deck.updatedAt)}</p>
            </Link>
          ))
        ) : (
          <div className="rounded-[1.75rem] border border-dashed border-[var(--border)] bg-white/70 p-8">
            <p className="text-lg font-semibold">No decks matched your search.</p>
            <p className="fine-print mt-2">Try a different query or create a new deck from PDF.</p>
          </div>
        )}
      </section>
    </div>
  );
}
