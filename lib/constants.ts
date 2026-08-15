export const ROLES = {
  PATIENT: "PATIENT",
  DOCTOR: "DOCTOR",
  ADMIN: "ADMIN",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const CONSULTATION_MODES = ["IN_PERSON", "ONLINE", "BOTH"] as const;
export type ConsultationMode = (typeof CONSULTATION_MODES)[number];

export const VERIFICATION_STATUS = ["PENDING", "VERIFIED", "REJECTED"] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUS)[number];

export const APPOINTMENT_STATUS = [
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUS)[number];

export const PAYMENT_STATUS = ["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUS)[number];

export const DOCUMENT_TYPES = ["PRESCRIPTION", "REPORT", "OTHER"] as const;
export type DocumentType = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_STATUS = ["PENDING", "PROCESSED", "FAILED"] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUS)[number];

export const MESSAGE_ROLES = ["user", "assistant", "system"] as const;
export type MessageRole = (typeof MESSAGE_ROLES)[number];

export const ASSESSMENT_STATUS = ["IN_PROGRESS", "COMPLETED"] as const;
export type AssessmentStatus = (typeof ASSESSMENT_STATUS)[number];

export const NOTIFICATION_TYPES = [
  "APPOINTMENT_BOOKED",
  "APPOINTMENT_CONFIRMED",
  "APPOINTMENT_CANCELLED",
  "APPOINTMENT_RESCHEDULED",
  "APPOINTMENT_REMINDER",
  "DOCTOR_VERIFICATION_RESULT",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const EXCEPTION_TYPES = ["HOLIDAY", "UNAVAILABLE", "EXTRA"] as const;
export type ExceptionType = (typeof EXCEPTION_TYPES)[number];

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export type Gender = (typeof GENDERS)[number];

export const BLOOD_GROUPS = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
  "UNKNOWN",
] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];
