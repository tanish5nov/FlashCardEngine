import { InferSchemaType, Model, Schema, model, models } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    createdAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

export type UserDocument = InferSchemaType<typeof userSchema> & { _id: string };

export const UserModel =
  (models.User as Model<UserDocument>) || model<UserDocument>("User", userSchema);
