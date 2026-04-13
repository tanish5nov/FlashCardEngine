import { InferSchemaType, Model, Schema, model, models } from "mongoose";

const deckSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    sourceFileName: { type: String, required: true },
    summary: { type: String, default: "" },
    revisionNotes: { type: String, default: "" },
    status: {
      type: String,
      enum: ["ready", "processing", "error"],
      default: "ready",
    },
    totalCards: { type: Number, default: 0 },
    dueCount: { type: Number, default: 0 },
    masteredCount: { type: Number, default: 0 },
    learningCount: { type: Number, default: 0 },
    strugglingCount: { type: Number, default: 0 },
    lastStudiedAt: { type: Date },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export type DeckDocument = InferSchemaType<typeof deckSchema> & { _id: string };

export const DeckModel =
  (models.Deck as Model<DeckDocument>) || model<DeckDocument>("Deck", deckSchema);
