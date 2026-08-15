import { z } from "zod";
import { GENDERS, BLOOD_GROUPS } from "@/lib/constants";

export const patientProfileSchema = z.object({
  dateOfBirth: z.string().trim().optional().or(z.literal("")),
  gender: z.enum(GENDERS).optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  emergencyContact: z
    .object({
      name: z.string().trim().max(120).optional().or(z.literal("")),
      phone: z.string().trim().max(20).optional().or(z.literal("")),
      relation: z.string().trim().max(60).optional().or(z.literal("")),
    })
    .optional(),
});

export type PatientProfileInput = z.infer<typeof patientProfileSchema>;
