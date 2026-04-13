import { notFound } from "next/navigation";
import Link from "next/link";
import { CardEditor } from "@/components/card-editor";
import { DeleteDeckButton } from "@/components/deck-actions";
import { requireUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { CardModel } from "@/models/Card";
import { DeckModel } from "@/models/Deck";
import { ReviewStateModel } from "@/models/ReviewState";
import { SourceChunkModel } from "@/models/SourceChunk";

export default async function DeckDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  await connectToDatabase();

  const [deck, cards, chunks, reviewStates] = await Promise.all([
    DeckModel.findOne({ _id: id, userId: user._id }).lean(),
    CardModel.find({ deckId: id, userId: user._id }).sort({ createdAt: 1 }).lean(),
    SourceChunkModel.find({ deckId: id }).sort({ orderIndex: 1 }).lean(),
    ReviewStateModel.find({ deckId: id, userId: user._id }).lean(),
  ]);

  if (!deck) {
    notFound();
  }

  const struggling = reviewStates.filter((state) => state.status === "struggling").length;

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
              {deck.sourceFileName}
            </p>
            <h2 className="section-title mt-3 text-4xl font-semibold">{deck.title}</h2>
            <p className="fine-print mt-4 max-w-2xl">{deck.summary}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/review?deck=${deck._id}`}
              className="rounded-2xl bg-[var(--accent)] px-4 py-3 font-semibold text-white"
            >
              Review this deck
            </Link>
            <DeleteDeckButton deckId={String(deck._id)} />
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <div className="rounded-[1.5rem] bg-[var(--card-strong)] p-4">
            <p className="fine-print">Cards</p>
            <p className="mt-2 text-3xl font-semibold">{deck.totalCards}</p>
          </div>
          <div className="rounded-[1.5rem] bg-[var(--card-strong)] p-4">
            <p className="fine-print">Due now</p>
            <p className="mt-2 text-3xl font-semibold">{deck.dueCount}</p>
          </div>
          <div className="rounded-[1.5rem] bg-[var(--card-strong)] p-4">
            <p className="fine-print">Mastered</p>
            <p className="mt-2 text-3xl font-semibold">{deck.masteredCount}</p>
          </div>
          <div className="rounded-[1.5rem] bg-[var(--card-strong)] p-4">
            <p className="fine-print">Struggling</p>
            <p className="mt-2 text-3xl font-semibold">{struggling}</p>
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
          <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
            Source map
          </p>
          <h3 className="section-title mt-2 text-3xl font-semibold">Where the deck came from</h3>
          <div className="mt-6 space-y-4">
            {chunks.map((chunk, index) => (
              <article key={String(chunk._id)} className="min-w-0 rounded-[1.5rem] bg-[var(--card-strong)] p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="min-w-0 break-words text-lg font-semibold">{chunk.heading}</p>
                  <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                    {chunk.chunkType}
                  </span>
                </div>
                <p className="fine-print mt-3">Section {index + 1}</p>
                <p className="mt-3 line-clamp-5 break-words leading-7 text-[var(--muted-foreground)]">
                  {chunk.content}
                </p>
              </article>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
            <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
              Deck cards
            </p>
            <h3 className="section-title mt-2 text-3xl font-semibold">Refine the generated cards</h3>
            <p className="fine-print mt-3">
              Last updated {formatDate(deck.updatedAt)}. You can favorite or edit cards before your
              next review session.
            </p>
          </div>

          <div className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
            <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
              Revision notes
            </p>
            <h3 className="section-title mt-2 text-3xl font-semibold">Quick recap before review</h3>
            <pre className="mt-4 whitespace-pre-wrap break-words rounded-[1.5rem] bg-[var(--card-strong)] p-5 text-sm leading-7 text-[var(--muted-foreground)]">
              {deck.revisionNotes || "Revision notes will appear here after deck generation."}
            </pre>
          </div>

          {cards.map((card) => (
            <CardEditor
              key={String(card._id)}
              card={{
                _id: String(card._id),
                question: card.question,
                answer: card.answer,
                difficulty: card.difficulty,
                sourceHeading: card.sourceHeading,
                isFavorite: card.isFavorite,
              }}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
