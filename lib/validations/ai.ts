import { z } from "zod";

export const createMessageSchema = z.object({
  content: z.string().trim().min(1, "Message cannot be empty").max(4000, "Message is too long"),
});

export type CreateMessageInput = z.infer<typeof createMessageSchema>;

export const createConversationSchema = z.object({
  title: z.string().trim().max(120).optional(),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
