import { z } from "zod";
import { CONSULTATION_MODES } from "@/lib/constants";

export const doctorProfileSchema = z.object({
  specialization: z.string().min(1, "Specialization is required"),
  qualifications: z
    .array(z.string().trim().min(1))
    .min(1, "Add at least one qualification"),
  experience: z.coerce.number().int().min(0).max(70),
  bio: z.string().trim().max(2000).optional().or(z.literal("")),
  consultationFee: z.coerce.number().min(0, "Fee cannot be negative"),
  clinicName: z.string().trim().max(200).optional().or(z.literal("")),
  clinicAddress: z.string().trim().max(300).optional().or(z.literal("")),
  city: z.string().trim().min(1, "City is required"),
  consultationMode: z.enum(CONSULTATION_MODES),
});

export type DoctorProfileInput = z.infer<typeof doctorProfileSchema>;

export const doctorVerificationSchema = z.object({
  verificationStatus: z.enum(["PENDING", "VERIFIED", "REJECTED"]),
});
