import { InferSchemaType, Model, Schema, model, models } from "mongoose";

const sourceChunkSchema = new Schema(
  {
    deckId: { type: Schema.Types.ObjectId, ref: "Deck", required: true, index: true },
    heading: { type: String, required: true },
    content: { type: String, required: true },
    chunkType: {
      type: String,
      enum: ["concept", "definition", "example", "formula", "list"],
      default: "concept",
    },
    orderIndex: { type: Number, required: true },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export type SourceChunkDocument = InferSchemaType<typeof sourceChunkSchema> & {
  _id: string;
};

export const SourceChunkModel =
  (models.SourceChunk as Model<SourceChunkDocument>) ||
  model<SourceChunkDocument>("SourceChunk", sourceChunkSchema);
