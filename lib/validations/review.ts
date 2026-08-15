import { z } from "zod";

export const createReviewSchema = z.object({
  appointmentId: z.string().min(1, "Appointment is required"),
  rating: z.number().int().min(1, "Rating must be between 1 and 5").max(5),
  comment: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
