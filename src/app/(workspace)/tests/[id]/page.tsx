import { notFound } from "next/navigation";
import { TestRunner } from "@/components/test-runner";
import { requireUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { TestModel } from "@/models/Test";

export default async function TestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  await connectToDatabase();

  const test = await TestModel.findOne({ _id: id, userId: user._id }).lean();
  if (!test) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">Test summary</p>
        <h2 className="section-title mt-2 text-4xl font-semibold">{test.title}</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <div className="rounded-[1.5rem] bg-[var(--card-strong)] p-4">
            <p className="fine-print">Status</p>
            <p className="mt-2 text-2xl font-semibold capitalize">{test.status}</p>
          </div>
          <div className="rounded-[1.5rem] bg-[var(--card-strong)] p-4">
            <p className="fine-print">Total score</p>
            <p className="mt-2 text-2xl font-semibold">{test.maxScore || test.totalQuestions * 10}</p>
          </div>
          <div className="rounded-[1.5rem] bg-[var(--card-strong)] p-4">
            <p className="fine-print">Obtained score</p>
            <p className="mt-2 text-2xl font-semibold">{test.totalScore}</p>
          </div>
          <div className="rounded-[1.5rem] bg-[var(--card-strong)] p-4">
            <p className="fine-print">Submitted on</p>
            <p className="mt-2 text-2xl font-semibold">
              {test.submittedAt ? formatDate(test.submittedAt) : "Not yet"}
            </p>
          </div>
        </div>
      </section>

      <TestRunner
        testId={String(test._id)}
        title={test.title}
        startAt={new Date(test.startAt).toISOString()}
        endAt={new Date(test.endAt).toISOString()}
        status={test.status}
        maxScore={test.maxScore || test.totalQuestions * 10}
        questions={test.questions.map((question) => ({
          cardId: String(question.cardId),
          deckId: String(question.deckId),
          question: question.question,
          expectedAnswer: question.expectedAnswer,
          sourceHeading: question.sourceHeading,
          userAnswer: question.userAnswer,
          feedback: question.feedback,
          verdict: question.verdict,
          score: question.score,
        }))}
      />
    </div>
  );
}
