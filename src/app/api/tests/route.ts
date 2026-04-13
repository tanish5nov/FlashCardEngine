import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { isUsableCard } from "@/lib/flashcards";
import { CardModel } from "@/models/Card";
import { DeckModel } from "@/models/Deck";
import { TestModel } from "@/models/Test";

const schema = z.object({
  title: z.string().trim().max(120).optional().or(z.literal("")),
  startAt: z.string(),
  endAt: z.string(),
  deckSelections: z.array(
    z.object({
      deckId: z.string(),
      questionCount: z.number().int().min(0),
    }),
  ),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = schema.parse(await request.json());
    await connectToDatabase();

    const startAt = new Date(body.startAt);
    const endAt = new Date(body.endAt);

    if (Number.isNaN(startAt.getTime()) || Number.isNaN(endAt.getTime()) || endAt <= startAt) {
      return NextResponse.json({ error: "Provide a valid test start and end time." }, { status: 400 });
    }

    if (!body.deckSelections.length) {
      return NextResponse.json(
        { error: "At least one deck should be selected to create a test." },
        { status: 400 },
      );
    }

    const decks = await DeckModel.find({
      _id: { $in: body.deckSelections.map((selection) => selection.deckId) },
      userId: user._id,
    }).lean();

    const deckMap = new Map(decks.map((deck) => [String(deck._id), deck]));
    const questions = [];
    const deckSelections = [];

    for (const selection of body.deckSelections) {
      const deck = deckMap.get(selection.deckId);
      if (!deck) {
        return NextResponse.json({ error: "One or more selected decks were not found." }, { status: 400 });
      }

      if (selection.questionCount < 0) {
        return NextResponse.json(
          { error: `Minimum 0 questions should be selected for ${deck.title}.` },
          { status: 400 },
        );
      }

      if (selection.questionCount > deck.totalCards) {
        return NextResponse.json(
          {
            error: `You can't select more than ${deck.totalCards} questions in ${deck.title}.`,
          },
          { status: 400 },
        );
      }

      if (selection.questionCount === 0) {
        continue;
      }

      const cards = await CardModel.find({
        deckId: selection.deckId,
        userId: user._id,
      })
        .lean();

      const usableCards = shuffle(
        cards.filter((card) => isUsableCard(card.question, card.answer)),
      ).slice(0, selection.questionCount);

      if (usableCards.length < selection.questionCount) {
        return NextResponse.json(
          {
            error: `Only ${usableCards.length} usable questions are available in ${deck.title}. Reduce the count or improve the deck cards.`,
          },
          { status: 400 },
        );
      }

      deckSelections.push({
        deckId: deck._id,
        deckTitle: deck.title,
        questionCount: selection.questionCount,
      });

      questions.push(
        ...usableCards.map((card) => ({
          cardId: card._id,
          deckId: card.deckId,
          question: card.question,
          expectedAnswer: card.answer,
          sourceHeading: card.sourceHeading,
        })),
      );
    }

    if (!questions.length) {
      return NextResponse.json(
        { error: "To start a test, at least one question should be selected." },
        { status: 400 },
      );
    }

    const now = new Date();
    const test = await TestModel.create({
      userId: user._id,
      title: body.title || `Custom test · ${now.toLocaleDateString()}`,
      startAt,
      endAt,
      status: startAt > now ? "scheduled" : "active",
      deckSelections,
      questions,
      totalQuestions: questions.length,
      maxScore: questions.length * 10,
    });

    return NextResponse.json({ ok: true, testId: String(test._id) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to create test.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

function shuffle<T>(items: T[]) {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }

  return copy;
}
