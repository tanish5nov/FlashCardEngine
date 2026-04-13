import { NextResponse } from "next/server";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { z } from "zod";
import { MAX_FILE_SIZE_BYTES } from "@/lib/constants";
import { connectToDatabase } from "@/lib/db";
import { createDeckArtifacts } from "@/lib/flashcards";
import { syncDeckStats } from "@/lib/deck-stats";
import { DeckModel } from "@/models/Deck";
import { SourceChunkModel } from "@/models/SourceChunk";
import { CardModel } from "@/models/Card";
import { ReviewStateModel } from "@/models/ReviewState";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";

declare global {
  var pdfjsWorker:
    | {
        WorkerMessageHandler?: unknown;
      }
    | undefined;
}

let pdfWorkerReady: Promise<void> | null = null;

async function ensurePdfWorker() {
  if (globalThis.pdfjsWorker?.WorkerMessageHandler) {
    return;
  }

  if (!pdfWorkerReady) {
    pdfWorkerReady = import("pdfjs-dist/legacy/build/pdf.worker.mjs").then((workerModule) => {
      globalThis.pdfjsWorker = workerModule;
    });
  }

  await pdfWorkerReady;
}

const schema = z.object({
  title: z.string().trim().max(120).optional().or(z.literal("")),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await ensurePdfWorker();

    const formData = await request.formData();
    const file = formData.get("file");
    const fields = schema.parse({ title: formData.get("title") });

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "A PDF file is required." }, { status: 400 });
    }

    if (file.type !== "application/pdf") {
      return NextResponse.json({ error: "Only PDF uploads are supported." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json({ error: "Please use a PDF under 8 MB." }, { status: 400 });
    }

    const buffer = new Uint8Array(await file.arrayBuffer());
    const loadingTask = getDocument({
      data: buffer,
      useWorkerFetch: false,
      isEvalSupported: false,
      disableFontFace: true,
      useSystemFonts: true,
    });
    const pdf = await loadingTask.promise;

    const pageTexts: string[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const pageText = textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();

      if (pageText) {
        pageTexts.push(pageText);
      }
    }

    await pdf.destroy();
    const sourceText = pageTexts.join("\n\n").trim();

    if (!sourceText || sourceText.length < 120) {
      return NextResponse.json(
        { error: "This PDF did not produce enough readable text for deck generation." },
        { status: 400 },
      );
    }

    await connectToDatabase();

    const title = fields.title?.trim() || file.name.replace(/\.pdf$/i, "");
    const deck = await DeckModel.create({
      userId: user._id,
      title,
      sourceFileName: file.name,
      status: "processing",
      summary: "Generating deck...",
      revisionNotes: "",
    });

    const artifacts = await createDeckArtifacts(sourceText, title);

    const chunkDocuments = await SourceChunkModel.insertMany(
      artifacts.chunks.map((chunk) => ({
        deckId: deck._id,
        heading: chunk.heading,
        content: chunk.content,
        chunkType: chunk.chunkType,
        orderIndex: chunk.orderIndex,
      })),
    );

    const chunkMap = new Map(chunkDocuments.map((chunk, index) => [index, chunk]));

    await CardModel.insertMany(
      artifacts.cards.map((card) => ({
        userId: user._id,
        deckId: deck._id,
        chunkId: chunkMap.get(card.chunkIndex)?._id,
        question: card.question,
        answer: card.answer,
        cardType: card.cardType,
        difficulty: card.difficulty,
        sourceHeading: card.sourceHeading,
      })),
    );

    const cards = await CardModel.find({ deckId: deck._id }).lean();

    await ReviewStateModel.insertMany(
      cards.map((card) => ({
        userId: user._id,
        cardId: card._id,
        deckId: deck._id,
        dueAt: new Date(),
      })),
    );

    deck.status = "ready";
    deck.summary = artifacts.summary;
    deck.revisionNotes = artifacts.revisionNotes;
    await deck.save();
    await syncDeckStats(deck._id);

    return NextResponse.json({ ok: true, deckId: String(deck._id) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Deck generation failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
