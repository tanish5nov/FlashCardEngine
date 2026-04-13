import { Types } from "mongoose";
import { CardModel } from "@/models/Card";
import { DeckModel } from "@/models/Deck";
import { ReviewStateModel } from "@/models/ReviewState";

export async function syncDeckStats(deckId: string | Types.ObjectId) {
  const [totalCards, reviewStates] = await Promise.all([
    CardModel.countDocuments({ deckId }),
    ReviewStateModel.find({ deckId }).lean(),
  ]);

  const now = new Date();
  const dueCount = reviewStates.filter((state) => new Date(state.dueAt) <= now).length;
  const masteredCount = reviewStates.filter((state) => state.status === "mastered").length;
  const learningCount = reviewStates.filter((state) => state.status === "learning").length;
  const strugglingCount = reviewStates.filter((state) => state.status === "struggling").length;

  await DeckModel.findByIdAndUpdate(deckId, {
    totalCards,
    dueCount,
    masteredCount,
    learningCount,
    strugglingCount,
  });
}
