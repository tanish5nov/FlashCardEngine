import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { gradeAnswerWithOllama } from "@/lib/test-grading";
import { StudySessionModel } from "@/models/StudySession";
import { TestModel } from "@/models/Test";

const schema = z.object({
  answers: z.array(
    z.object({
      cardId: z.string(),
      userAnswer: z.string(),
    }),
  ),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = schema.parse(await request.json());
    await connectToDatabase();

    const test = await TestModel.findOne({ _id: id, userId: user._id });
    if (!test) {
      return NextResponse.json({ error: "Test not found." }, { status: 404 });
    }

    const answerMap = new Map(body.answers.map((answer) => [answer.cardId, answer.userAnswer]));
    let totalScore = 0;

    for (const question of test.questions) {
      const userAnswer = answerMap.get(String(question.cardId)) ?? "";
      const grade = await gradeAnswerWithOllama({
        question: question.question,
        originalAnswer: question.expectedAnswer,
        userAnswer,
      });

      question.userAnswer = userAnswer;
      question.score = grade.score;
      question.verdict = grade.verdict;
      question.feedback = grade.feedback;
      totalScore += grade.score;
    }

    test.totalScore = totalScore;
    test.maxScore = test.totalQuestions * 10;
    test.status = new Date() > new Date(test.endAt) ? "expired" : "submitted";
    test.submittedAt = new Date();
    await test.save();

    await StudySessionModel.create({
      userId: user._id,
      reviewedCount: test.totalQuestions,
      correctCount: test.questions.filter((question) => question.verdict !== "incorrect").length,
      startedAt: test.startAt,
      endedAt: test.submittedAt,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to submit test.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
