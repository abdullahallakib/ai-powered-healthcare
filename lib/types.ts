import type {
  ConsultationMode,
  VerificationStatus,
  AppointmentStatus,
  DocumentType,
  DocumentStatus,
  AssessmentStatus,
  MessageRole,
  PaymentStatus,
  ExceptionType,
} from "@/lib/constants";

export type SerializedDoctor = {
  _id: string;
  slug: string;
  userId: { _id: string; name: string; avatar?: string; phone?: string };
  specialization: { _id: string; name: string; slug: string; icon?: string };
  qualifications: string[];
  experience: number;
  bio?: string;
  consultationFee: number;
  clinicName?: string;
  clinicAddress?: string;
  city: string;
  consultationMode: ConsultationMode;
  verificationStatus: VerificationStatus;
  rating: number;
  ratingCount: number;
};

export type SerializedRescheduleEntry = {
  fromDate: string;
  fromStartTime: string;
  toDate: string;
  toStartTime: string;
  changedAt: string;
  changedBy: string;
};

export type SerializedAppointment = {
  _id: string;
  patientId: { _id: string; name: string; avatar?: string; phone?: string } | string;
  doctorId: SerializedDoctor | string;
  date: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  reason: string;
  notes?: string;
  consultationMode: ConsultationMode;
  feeSnapshot: number;
  paymentStatus: PaymentStatus;
  cancellation?: {
    reason?: string;
    cancelledBy?: string;
    cancelledAt?: string;
  };
  rescheduleHistory: SerializedRescheduleEntry[];
  createdAt: string;
  hasReview?: boolean;
};

export type SerializedWeeklyScheduleEntry = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  breakStart?: string;
  breakEnd?: string;
};

export type SerializedAvailabilityException = {
  date: string;
  type: ExceptionType;
  startTime?: string;
  endTime?: string;
};

export type SerializedAvailability = {
  weeklySchedule: SerializedWeeklyScheduleEntry[];
  exceptions: SerializedAvailabilityException[];
  slotDurationMinutes: number;
  maxAppointmentsPerDay?: number;
};

export type SerializedConversation = {
  _id: string;
  title: string;
  lastMessageAt: string;
  createdAt: string;
};

export type SerializedMessage = {
  _id: string;
  conversationId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
};

export type SerializedSymptomAssessment = {
  _id: string;
  conversationId: string;
  chiefComplaint: string;
  symptoms: string[];
  duration?: string;
  severity?: string;
  associatedSymptoms: string[];
  answers: { question: string; answer: string }[];
  questionCount: number;
  status: AssessmentStatus;
  suggestedSpecialization?: { _id: string; name: string; slug: string } | null;
  summary?: string;
  emergencyFlag: boolean;
  createdAt: string;
};

export type SerializedHealthDocument = {
  _id: string;
  type: DocumentType;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  extraction?: {
    medicines?: { name: string; dosage?: string; frequency?: string; duration?: string; instructions?: string }[];
    reportValues?: { testName: string; value?: string; referenceRange?: string; outOfRange?: boolean; note?: string }[];
    plainExplanation?: string;
    extractionNote?: string;
  };
  createdAt: string;
};
