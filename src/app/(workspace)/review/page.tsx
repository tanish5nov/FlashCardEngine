import { ReviewSession } from "@/components/review-session";
import { requireUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { formatRelativeDay } from "@/lib/utils";
import { CardModel } from "@/models/Card";
import { DeckModel } from "@/models/Deck";
import { ReviewStateModel } from "@/models/ReviewState";

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ deck?: string | string[] }>;
}) {
  const params = await searchParams;
  const user = await requireUser();
  await connectToDatabase();
  const selectedDecks = Array.isArray(params.deck)
    ? params.deck
    : params.deck
      ? [params.deck]
      : [];

  const now = new Date();
  const decks = await DeckModel.find({ userId: user._id }).sort({ updatedAt: -1 }).lean();
  const reviewStates = await ReviewStateModel.find({
    userId: user._id,
    dueAt: { $lte: now },
    ...(selectedDecks.length ? { deckId: { $in: selectedDecks } } : {}),
  })
    .sort({ dueAt: 1 })
    .limit(20)
    .lean();

  const cardIds = reviewStates.map((state) => String(state.cardId));
  const cards = await CardModel.find({ _id: { $in: cardIds } }).lean();
  const cardMap = new Map(cards.map((card) => [String(card._id), card]));

  const queue = reviewStates
    .map((state) => {
      const card = cardMap.get(String(state.cardId));
      if (!card) {
        return null;
      }

      return {
        cardId: String(card._id),
        deckId: String(state.deckId),
        question: card.question,
        answer: card.answer,
        sourceHeading: card.sourceHeading,
        dueLabel: formatRelativeDay(state.dueAt),
      };
    })
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
          Study today
        </p>
        <h2 className="section-title mt-2 text-4xl font-semibold">Review cards due now.</h2>
        <p className="fine-print mt-4">
          Each answer updates scheduling immediately, so familiar cards fade while shaky ones come
          back sooner.
        </p>
      </section>

      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
          Choose decks
        </p>
        <h3 className="section-title mt-2 text-3xl font-semibold">Pick today&apos;s study mix.</h3>
        <p className="fine-print mt-3">
          Select one or more decks to narrow the queue. If none are selected, all due decks are included.
        </p>

        <form className="mt-6 space-y-4">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {decks.map((deck) => (
              <label
                key={String(deck._id)}
                className="flex min-w-0 items-start gap-3 rounded-[1.5rem] border border-[var(--border)] bg-[var(--card-strong)] p-4"
              >
                <input
                  type="checkbox"
                  name="deck"
                  value={String(deck._id)}
                  defaultChecked={selectedDecks.includes(String(deck._id))}
                  className="mt-1 size-4 accent-[var(--accent)]"
                />
                <div className="min-w-0">
                  <p className="font-semibold break-words">{deck.title}</p>
                  <p className="fine-print mt-1">
                    {deck.dueCount} due · {deck.totalCards} cards
                  </p>
                </div>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <button className="rounded-2xl bg-[var(--accent)] px-5 py-3 font-semibold text-white">
              Apply deck filter
            </button>
            <a href="/review" className="rounded-2xl border border-[var(--border)] px-5 py-3 font-semibold">
              Reset
            </a>
          </div>
        </form>
      </section>

      {queue.length ? (
        <ReviewSession cards={queue} />
      ) : (
        <div className="rounded-[2rem] border border-dashed border-[var(--border)] bg-white/70 p-10 text-center">
          <p className="text-2xl font-semibold">Nothing due right now.</p>
          <p className="fine-print mt-3">
            You&apos;ve cleared the current queue. Create a new deck or come back after more cards are
            scheduled.
          </p>
        </div>
      )}
    </div>
  );
}
