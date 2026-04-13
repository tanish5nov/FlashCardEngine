import Link from "next/link";
import { TestBuilderForm } from "@/components/test-builder-form";
import { requireUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { DeckModel } from "@/models/Deck";
import { TestModel } from "@/models/Test";

export default async function TestsPage() {
  const user = await requireUser();
  await connectToDatabase();

  const [decks, tests] = await Promise.all([
    DeckModel.find({ userId: user._id }).sort({ updatedAt: -1 }).lean(),
    TestModel.find({ userId: user._id }).sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">Test mode</p>
        <h2 className="section-title mt-2 text-4xl font-semibold">Build a timed test from your decks.</h2>
        <p className="fine-print mt-4">
          Choose decks first, set start and end times, and decide how many questions should come from each selected deck.
        </p>
      </section>

      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <TestBuilderForm
          decks={decks.map((deck) => ({
            id: String(deck._id),
            title: deck.title,
            totalCards: deck.totalCards,
          }))}
        />
      </section>

      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <div>
          <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
            Previous tests
          </p>
          <h3 className="section-title mt-2 text-3xl font-semibold">Past test results</h3>
          <p className="fine-print mt-3">
            Open any row to inspect the full result breakdown, answers, and per-question marks.
          </p>
        </div>

        {tests.length ? (
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-3">
              <thead>
                <tr className="text-left text-sm text-[var(--muted-foreground)]">
                  <th className="px-4">Title</th>
                  <th className="px-4">Status</th>
                  <th className="px-4">Questions</th>
                  <th className="px-4">Score</th>
                  <th className="px-4">Created</th>
                </tr>
              </thead>
              <tbody>
                {tests.map((test) => (
                  <tr key={String(test._id)} className="bg-[var(--card-strong)]">
                    <td className="rounded-l-[1.25rem] px-4 py-4">
                      <Link href={`/tests/${test._id}`} className="block">
                        <p className="font-semibold">{test.title}</p>
                      </Link>
                    </td>
                    <td className="px-4 py-4 capitalize">{test.status}</td>
                    <td className="px-4 py-4">{test.totalQuestions}</td>
                    <td className="px-4 py-4">
                      {test.status === "submitted" || test.status === "expired"
                        ? `${test.totalScore}/${test.maxScore || test.totalQuestions * 10}`
                        : `- / ${test.maxScore || test.totalQuestions * 10}`}
                    </td>
                    <td className="rounded-r-[1.25rem] px-4 py-4">{formatDate(test.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-6 rounded-[1.5rem] border border-dashed border-[var(--border)] p-8">
            <p className="text-lg font-semibold">No tests created yet.</p>
            <p className="fine-print mt-2">Create a test and its results will appear here.</p>
          </div>
        )}
      </section>
    </div>
  );
}
