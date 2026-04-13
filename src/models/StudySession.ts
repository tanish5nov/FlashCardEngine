import { InferSchemaType, Model, Schema, model, models } from "mongoose";

const studySessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    deckId: { type: Schema.Types.ObjectId, ref: "Deck", index: true },
    reviewedCount: { type: Number, default: 0 },
    correctCount: { type: Number, default: 0 },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export type StudySessionDocument = InferSchemaType<typeof studySessionSchema> & {
  _id: string;
};

export const StudySessionModel =
  (models.StudySession as Model<StudySessionDocument>) ||
  model<StudySessionDocument>("StudySession", studySessionSchema);
