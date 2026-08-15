import { z } from "zod";

export const specializationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  icon: z.string().trim().max(50).optional().or(z.literal("")),
});

export type SpecializationInput = z.infer<typeof specializationSchema>;
