import { InferSchemaType, Model, Schema, model, models } from "mongoose";

const testQuestionSchema = new Schema(
  {
    cardId: { type: Schema.Types.ObjectId, ref: "Card", required: true },
    deckId: { type: Schema.Types.ObjectId, ref: "Deck", required: true },
    question: { type: String, required: true },
    expectedAnswer: { type: String, required: true },
    sourceHeading: { type: String, default: "" },
    userAnswer: { type: String, default: "" },
    score: { type: Number, default: 0 },
    verdict: {
      type: String,
      enum: ["pending", "correct", "partial", "incorrect"],
      default: "pending",
    },
    feedback: { type: String, default: "" },
  },
  { _id: false },
);

const testSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true },
    startAt: { type: Date, required: true },
    endAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ["scheduled", "active", "submitted", "expired"],
      default: "scheduled",
    },
    deckSelections: [
      {
        deckId: { type: Schema.Types.ObjectId, ref: "Deck", required: true },
        deckTitle: { type: String, required: true },
        questionCount: { type: Number, required: true },
      },
    ],
    questions: [testQuestionSchema],
    totalQuestions: { type: Number, default: 0 },
    totalScore: { type: Number, default: 0 },
    maxScore: { type: Number, default: 0 },
    submittedAt: { type: Date },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export type TestDocument = InferSchemaType<typeof testSchema> & { _id: string };

export const TestModel =
  (models.Test as Model<TestDocument>) || model<TestDocument>("Test", testSchema);
