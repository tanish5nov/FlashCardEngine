import { Heatmap } from "@/components/heatmap";
import { TestsLastFiveDaysChart } from "@/components/tests-last-five-days-chart";
import { requireUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { CardModel } from "@/models/Card";
import { DeckModel } from "@/models/Deck";
import { ReviewStateModel } from "@/models/ReviewState";
import { StudySessionModel } from "@/models/StudySession";
import { TestModel } from "@/models/Test";

export default async function ProfilePage() {
  const user = await requireUser();
  await connectToDatabase();

  const [deckCount, cardCount, favoriteCount, dueCount, sessions, testsTaken, tests] = await Promise.all([
    DeckModel.countDocuments({ userId: user._id }),
    CardModel.countDocuments({ userId: user._id }),
    CardModel.countDocuments({ userId: user._id, isFavorite: true }),
    ReviewStateModel.countDocuments({ userId: user._id, dueAt: { $lte: new Date() } }),
    StudySessionModel.find({ userId: user._id }).sort({ createdAt: -1 }).lean(),
    TestModel.countDocuments({ userId: user._id, status: { $in: ["submitted", "expired"] } }),
    TestModel.find({ userId: user._id, status: { $in: ["submitted", "expired"] } }).lean(),
  ]);

  const heatmapPoints = buildHeatmapPoints(sessions, tests);
  const testsLastFiveDays = buildTestsLastFiveDays(tests);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
          Learner profile
        </p>
        <h2 className="section-title mt-3 text-4xl font-semibold">{user.name}</h2>
        <p className="fine-print mt-3">{user.email}</p>
        <p className="fine-print mt-2">Workspace created {formatDate(user.createdAt)}</p>

        <div className="mt-8 rounded-[1.5rem] bg-[var(--card-strong)] p-5">
          <p className="text-lg font-semibold">Current strategy</p>
          <p className="fine-print mt-3">
            Retainr keeps generation narrow and reliable, then invests the real value in review
            cadence, progress clarity, and persistent deck management.
          </p>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {[
          { label: "Decks", value: deckCount },
          { label: "Cards", value: cardCount },
          { label: "Favorites", value: favoriteCount },
          { label: "Due today", value: dueCount },
          { label: "Tests taken", value: testsTaken },
          {
            label: "Questions practised",
            value: sessions.reduce((sum, session) => sum + session.reviewedCount, 0),
          },
        ].map((item) => (
          <div key={item.label} className="rounded-[1.75rem] border border-[var(--border)] bg-white/70 p-5">
            <p className="fine-print">{item.label}</p>
            <p className="section-title mt-4 text-4xl font-semibold">{item.value}</p>
          </div>
        ))}
      </section>
      </div>

      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
          Consistency heatmap
        </p>
        <h3 className="section-title mt-2 text-3xl font-semibold">Practice and test intensity</h3>
        <p className="fine-print mt-3">
          Each tile combines question practice and completed tests for a day. More activity pushes the tile deeper green.
        </p>
        <div className="mt-6 flex flex-col gap-6 xl:flex-row xl:items-start">
          <div className="overflow-x-auto">
            <Heatmap points={heatmapPoints} />
          </div>
          <TestsLastFiveDaysChart points={testsLastFiveDays} />
        </div>
      </section>
    </div>
  );
}

function buildHeatmapPoints(
  sessions: Array<{ createdAt: Date; reviewedCount: number }>,
  tests: Array<{ submittedAt?: Date | null; createdAt: Date }>,
) {
  const reviewMap = new Map<string, number>();
  const testMap = new Map<string, number>();

  sessions.forEach((session) => {
    const key = formatKey(session.createdAt);
    reviewMap.set(key, (reviewMap.get(key) ?? 0) + session.reviewedCount);
  });

  tests.forEach((test) => {
    const key = formatKey(test.submittedAt ?? test.createdAt);
    testMap.set(key, (testMap.get(key) ?? 0) + 1);
  });

  const points = [];
  for (let offset = 41; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - offset);
    const key = formatKey(date);
    const reviews = reviewMap.get(key) ?? 0;
    const tests = testMap.get(key) ?? 0;

    points.push({
      date: key,
      value: reviews + tests * 10,
      reviews,
      tests,
    });
  }

  return points;
}

function formatKey(date: Date) {
  return new Date(date).toISOString().slice(0, 10);
}

function buildTestsLastFiveDays(tests: Array<{ submittedAt?: Date | null; createdAt: Date }>) {
  const testMap = new Map<string, number>();

  tests.forEach((test) => {
    const key = formatKey(test.submittedAt ?? test.createdAt);
    testMap.set(key, (testMap.get(key) ?? 0) + 1);
  });

  const points = [];
  for (let offset = 4; offset >= 0; offset -= 1) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - offset);
    const key = formatKey(date);

    points.push({
      date: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
      }).format(date),
      label: offset === 0 ? "Today" : new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date),
      count: testMap.get(key) ?? 0,
    });
  }

  return points;
}
