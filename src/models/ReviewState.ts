import { InferSchemaType, Model, Schema, model, models } from "mongoose";

const reviewStateSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    cardId: { type: Schema.Types.ObjectId, ref: "Card", required: true, index: true },
    deckId: { type: Schema.Types.ObjectId, ref: "Deck", required: true, index: true },
    intervalDays: { type: Number, default: 1 },
    easinessFactor: { type: Number, default: 2.3 },
    repetitionCount: { type: Number, default: 0 },
    dueAt: { type: Date, default: Date.now },
    lastReviewedAt: { type: Date },
    lapses: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["new", "learning", "mastered", "struggling"],
      default: "new",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

reviewStateSchema.index({ userId: 1, cardId: 1 }, { unique: true });

export type ReviewStateDocument = InferSchemaType<typeof reviewStateSchema> & {
  _id: string;
};

export const ReviewStateModel =
  (models.ReviewState as Model<ReviewStateDocument>) ||
  model<ReviewStateDocument>("ReviewState", reviewStateSchema);
