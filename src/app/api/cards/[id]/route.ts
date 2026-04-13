import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { CardModel } from "@/models/Card";

const schema = z.object({
  question: z.string().trim().min(8).max(240).optional(),
  answer: z.string().trim().min(8).max(480).optional(),
  isFavorite: z.boolean().optional(),
});

export async function PATCH(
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

    await CardModel.updateOne({ _id: id, userId: user._id }, body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update card.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
