import { Schema, model, models, type Model, type Document, type Types } from "mongoose";

export interface IConversation extends Document {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  title: string;
  lastMessageAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema = new Schema<IConversation>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, default: "New conversation", maxlength: 120 },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

ConversationSchema.index({ patientId: 1, lastMessageAt: -1 });

export const Conversation: Model<IConversation> =
  models.Conversation || model<IConversation>("Conversation", ConversationSchema);
