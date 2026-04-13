import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { CardModel } from "@/models/Card";
import { DeckModel } from "@/models/Deck";
import { ReviewStateModel } from "@/models/ReviewState";
import { SourceChunkModel } from "@/models/SourceChunk";
import { StudySessionModel } from "@/models/StudySession";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectToDatabase();
  const { id } = await params;

  await Promise.all([
    DeckModel.deleteOne({ _id: id, userId: user._id }),
    CardModel.deleteMany({ deckId: id, userId: user._id }),
    SourceChunkModel.deleteMany({ deckId: id }),
    ReviewStateModel.deleteMany({ deckId: id, userId: user._id }),
    StudySessionModel.deleteMany({ deckId: id, userId: user._id }),
  ]);

  return NextResponse.json({ ok: true });
}
