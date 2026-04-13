"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type TestQuestion = {
  cardId: string;
  deckId: string;
  question: string;
  expectedAnswer: string;
  sourceHeading: string;
  userAnswer: string;
  feedback?: string;
  verdict?: string;
  score?: number;
};

type TestRunnerProps = {
  testId: string;
  title: string;
  startAt: string;
  endAt: string;
  status: string;
  maxScore: number;
  questions: TestQuestion[];
};

export function TestRunner({ testId, title, startAt, endAt, status, maxScore, questions }: TestRunnerProps) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, string>>(
    () => Object.fromEntries(questions.map((question) => [question.cardId, question.userAnswer || ""])),
  );
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const startTime = new Date(startAt).getTime();
  const endTime = new Date(endAt).getTime();
  const beforeStart = now < startTime && status === "scheduled";
  const finished = status === "submitted" || status === "expired";
  const secondsRemaining = Math.max(0, Math.floor((endTime - now) / 1000));

  useEffect(() => {
    if (!beforeStart && !finished && now >= endTime) {
      void submitTest();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beforeStart, finished, now, endTime]);

  async function submitTest() {
    if (submitting || finished) {
      return;
    }

    setSubmitting(true);
    await fetch(`/api/tests/${testId}/submit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        answers: Object.entries(answers).map(([cardId, userAnswer]) => ({ cardId, userAnswer })),
      }),
    });
    router.refresh();
  }

  const scoreSummary = useMemo(
    () =>
      questions.reduce(
        (acc, question) => ({
          total: acc.total + (question.score ?? 0),
          max: acc.max + 10,
        }),
        { total: 0, max: 0 },
      ),
    [questions],
  );

  if (beforeStart) {
    return (
      <div className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-8">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">Scheduled test</p>
        <h2 className="section-title mt-3 text-4xl font-semibold">{title}</h2>
        <p className="fine-print mt-4">This test has not started yet.</p>
        <p className="mt-4 text-lg font-semibold">Starts at {new Date(startAt).toLocaleString()}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
        <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">Test mode</p>
        <h2 className="section-title mt-2 text-4xl font-semibold">{title}</h2>
        <p className="fine-print mt-3">
          {finished
            ? "The test has been graded against the stored card answers."
            : `Time remaining: ${formatSeconds(secondsRemaining)}.`}
        </p>
      </section>

      {questions.map((question, index) => (
        <article key={question.cardId} className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
          <p className="text-sm uppercase tracking-[0.22em] text-[var(--muted-foreground)]">
            Question {index + 1}
          </p>
          <h3 className="mt-3 break-words text-2xl font-semibold">{question.question}</h3>
          <p className="fine-print mt-2">{question.sourceHeading}</p>

          <textarea
            disabled={finished}
            value={answers[question.cardId] ?? ""}
            onChange={(event) =>
              setAnswers((current) => ({
                ...current,
                [question.cardId]: event.target.value,
              }))
            }
            className="mt-5 min-h-[140px] w-full rounded-2xl border border-[var(--border)] bg-[var(--card-strong)] px-4 py-3 outline-none"
            placeholder="Type your answer here..."
          />

          {finished ? (
            <div className="mt-5 rounded-[1.5rem] bg-[var(--card-strong)] p-4">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                Marks: {question.score}/10
              </p>
              <p className="fine-print mt-3 break-words">
                Original answer: {question.expectedAnswer}
              </p>
              <p className="fine-print mt-2 break-words">
                Your answer: {question.userAnswer || "No answer provided."}
              </p>
              <p className="fine-print mt-2 break-words">{question.feedback || "Evaluated after submission."}</p>
            </div>
          ) : null}
        </article>
      ))}

      {finished ? (
        <div className="rounded-[2rem] border border-[var(--border)] bg-white/70 p-6">
          <p className="text-lg font-semibold">
            Final score: {scoreSummary.total} / {maxScore || scoreSummary.max}
          </p>
        </div>
      ) : (
        <button
          onClick={submitTest}
          disabled={submitting}
          className="rounded-2xl bg-[var(--accent)] px-5 py-3 font-semibold text-white disabled:opacity-60"
        >
          {submitting ? "Submitting test..." : "Submit test"}
        </button>
      )}
    </div>
  );
}

function formatSeconds(seconds: number) {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return [hrs, mins, secs].map((value) => String(value).padStart(2, "0")).join(":");
}
