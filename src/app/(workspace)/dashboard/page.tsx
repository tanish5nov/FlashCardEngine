import Link from "next/link";
import { ArrowRight, BookOpenCheck, Clock3, Layers3, Sparkles } from "lucide-react";
import { connectToDatabase } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { requireUser } from "@/lib/auth";
import { DeckModel } from "@/models/Deck";
import { ReviewStateModel } from "@/models/ReviewState";
import { StudySessionModel } from "@/models/StudySession";

export default async function DashboardPage() {
  const user = await requireUser();
  await connectToDatabase();

  const now = new Date();
  const [recentDecks, dueToday, totalDecks, latestSession, favoriteCount] = await Promise.all([
    DeckModel.find({ userId: user._id }).sort({ createdAt: -1 }).limit(4).lean(),
    ReviewStateModel.countDocuments({ userId: user._id, dueAt: { $lte: now } }),
    DeckModel.countDocuments({ userId: user._id }),
    StudySessionModel.findOne({ userId: user._id }).sort({ createdAt: -1 }).lean(),
    ReviewStateModel.countDocuments({ userId: user._id, status: "mastered" }),
  ]);

  const stats = [
    { label: "Decks in library", value: totalDecks, icon: Layers3 },
    { label: "Cards due today", value: dueToday, icon: Clock3 },
    { label: "Mastered cards", value: favoriteCount, icon: BookOpenCheck },
  ];

  return (
    <div className="space-y-8">
      <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[2rem] bg-[linear-gradient(135deg,#103728,#1b6d4a)] p-8 text-white">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/12 px-4 py-2 text-sm">
            <Sparkles className="size-4" />
            Long-term retention engine
          </div>
          <h2 className="section-title mt-5 text-4xl font-semibold">
            Build decks once. Keep learning from them for weeks.
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-white/80">
            Your workspace tracks what is mastered, what is fragile, and what needs attention
            right now.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/upload"
              className="rounded-2xl bg-[var(--card-strong)] px-5 py-3 font-semibold !text-[var(--accent-strong)] shadow-sm"
            >
              Create a fresh deck
            </Link>
            <Link
              href="/review"
              className="rounded-2xl border border-white/20 px-5 py-3 font-semibold text-white"
            >
              Start today&apos;s review
            </Link>
          </div>
        </div>

        <div className="grid gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="rounded-[1.75rem] border border-[var(--border)] bg-white/70 p-5">
                <div className="flex items-center justify-between">
                  <p className="fine-print">{stat.label}</p>
                  <div className="rounded-2xl bg-[var(--accent-soft)] p-3 text-[var(--accent)]">
                    <Icon className="size-5" />
                  </div>
                </div>
                <p className="section-title mt-5 text-4xl font-semibold">{stat.value}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <div className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
                Recent decks
              </p>
              <h3 className="section-title mt-2 text-3xl font-semibold">Your active library</h3>
            </div>
            <Link href="/library" className="text-sm font-semibold text-[var(--accent)]">
              View all
            </Link>
          </div>

          <div className="mt-6 space-y-4">
            {recentDecks.length ? (
              recentDecks.map((deck) => (
                <Link
                  key={String(deck._id)}
                  href={`/decks/${deck._id}`}
                  className="flex items-center justify-between rounded-[1.5rem] border border-[var(--border)] bg-[var(--card-strong)] px-5 py-4 transition hover:-translate-y-0.5"
                >
                  <div>
                    <p className="text-lg font-semibold">{deck.title}</p>
                    <p className="fine-print mt-1">
                      {deck.totalCards} cards · {deck.dueCount} due · last studied{" "}
                      {formatDate(deck.lastStudiedAt ?? deck.createdAt)}
                    </p>
                  </div>
                  <ArrowRight className="size-5 text-[var(--accent)]" />
                </Link>
              ))
            ) : (
              <div className="rounded-[1.5rem] border border-dashed border-[var(--border)] px-5 py-10 text-center">
                <p className="text-lg font-semibold">No decks yet.</p>
                <p className="fine-print mt-2">Upload a PDF to generate your first study system.</p>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
          <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
            Study momentum
          </p>
          <h3 className="section-title mt-2 text-3xl font-semibold">What happens next</h3>

          <div className="mt-6 space-y-4">
            <div className="rounded-[1.5rem] bg-[var(--card-strong)] p-5">
              <p className="text-lg font-semibold">Review queue</p>
              <p className="fine-print mt-2">
                {dueToday
                  ? `${dueToday} cards are due today across your decks.`
                  : "No cards are due right now. Upload a deck or come back tomorrow."}
              </p>
            </div>

            <div className="rounded-[1.5rem] bg-[var(--card-strong)] p-5">
              <p className="text-lg font-semibold">Last study activity</p>
              <p className="fine-print mt-2">
                {latestSession
                  ? `Reviewed ${latestSession.reviewedCount} cards on ${formatDate(latestSession.createdAt)}.`
                  : "No completed review session yet."}
              </p>
            </div>

            <div className="rounded-[1.5rem] bg-[var(--card-strong)] p-5">
              <p className="text-lg font-semibold">Product direction</p>
              <p className="fine-print mt-2">
                This app prioritizes durable decks, adaptive review, and a full library over a
                one-shot upload utility.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
