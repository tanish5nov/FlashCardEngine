import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { syncDeckStats } from "@/lib/deck-stats";
import { Grade, nextReviewState } from "@/lib/review";
import { DeckModel } from "@/models/Deck";
import { ReviewStateModel } from "@/models/ReviewState";
import { StudySessionModel } from "@/models/StudySession";

const schema = z.object({
  cardId: z.string(),
  deckId: z.string(),
  grade: z.enum(["again", "hard", "good", "easy"] satisfies Grade[]),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = schema.parse(await request.json());
    await connectToDatabase();

    const state = await ReviewStateModel.findOne({
      userId: user._id,
      cardId: body.cardId,
      deckId: body.deckId,
    });

    if (!state) {
      return NextResponse.json({ error: "Review state not found." }, { status: 404 });
    }

    const next = nextReviewState(
      {
        easinessFactor: state.easinessFactor,
        intervalDays: state.intervalDays,
        repetitionCount: state.repetitionCount,
        lapses: state.lapses,
      },
      body.grade,
    );

    state.easinessFactor = next.easinessFactor;
    state.intervalDays = next.intervalDays;
    state.repetitionCount = next.repetitionCount;
    state.lapses = next.lapses;
    state.dueAt = next.dueAt;
    state.lastReviewedAt = new Date();
    state.status = next.status;
    await state.save();

    await Promise.all([
      DeckModel.findByIdAndUpdate(body.deckId, { lastStudiedAt: new Date() }),
      StudySessionModel.create({
        userId: user._id,
        deckId: body.deckId,
        reviewedCount: 1,
        correctCount: body.grade === "again" ? 0 : 1,
        startedAt: new Date(),
        endedAt: new Date(),
      }),
      syncDeckStats(body.deckId),
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save review.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
