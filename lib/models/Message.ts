import { Schema, model, models, type Model, type Document, type Types } from "mongoose";
import { MESSAGE_ROLES, type MessageRole } from "@/lib/constants";

export interface IMessage extends Document {
  _id: Types.ObjectId;
  conversationId: Types.ObjectId;
  role: MessageRole;
  content: string;
  attachments?: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const MessageSchema = new Schema<IMessage>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
    role: { type: String, enum: MESSAGE_ROLES, required: true },
    content: { type: String, required: true, maxlength: 8000 },
    attachments: [{ type: Schema.Types.ObjectId, ref: "HealthDocument" }],
  },
  { timestamps: true },
);

MessageSchema.index({ conversationId: 1, createdAt: 1 });

export const Message: Model<IMessage> =
  models.Message || model<IMessage>("Message", MessageSchema);
