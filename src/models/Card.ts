import { InferSchemaType, Model, Schema, model, models } from "mongoose";

const cardSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    deckId: { type: Schema.Types.ObjectId, ref: "Deck", required: true, index: true },
    chunkId: { type: Schema.Types.ObjectId, ref: "SourceChunk", required: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
    cardType: {
      type: String,
      enum: ["basic", "concept", "formula"],
      default: "basic",
    },
    difficulty: {
      type: String,
      enum: ["easy", "medium", "hard"],
      default: "medium",
    },
    sourceHeading: { type: String, default: "" },
    isFavorite: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export type CardDocument = InferSchemaType<typeof cardSchema> & { _id: string };

export const CardModel =
  (models.Card as Model<CardDocument>) || model<CardDocument>("Card", cardSchema);
