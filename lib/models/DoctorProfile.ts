import { Schema, model, models, type Model, type Document, type Types } from "mongoose";
import {
  CONSULTATION_MODES,
  VERIFICATION_STATUS,
  EXCEPTION_TYPES,
  type ConsultationMode,
  type VerificationStatus,
  type ExceptionType,
} from "@/lib/constants";

export interface IWeeklyScheduleEntry {
  dayOfWeek: number; // 0 (Sunday) - 6 (Saturday)
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  breakStart?: string;
  breakEnd?: string;
}

export interface IAvailabilityException {
  date: Date;
  type: ExceptionType;
  startTime?: string;
  endTime?: string;
}

export interface IDoctorProfile extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  slug: string;
  specialization: Types.ObjectId;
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
  weeklySchedule: IWeeklyScheduleEntry[];
  exceptions: IAvailabilityException[];
  slotDurationMinutes: number;
  maxAppointmentsPerDay?: number;
  createdAt: Date;
  updatedAt: Date;
}

const DoctorProfileSchema = new Schema<IDoctorProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    specialization: { type: Schema.Types.ObjectId, ref: "Specialization", required: true },
    qualifications: { type: [String], default: [] },
    experience: { type: Number, required: true, min: 0, max: 70 },
    bio: { type: String, maxlength: 2000 },
    consultationFee: { type: Number, required: true, min: 0 },
    clinicName: { type: String, trim: true },
    clinicAddress: { type: String, trim: true },
    city: { type: String, required: true, trim: true, index: true },
    consultationMode: {
      type: String,
      enum: CONSULTATION_MODES,
      default: "IN_PERSON",
    },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUS,
      default: "PENDING",
      index: true,
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },
    weeklySchedule: [
      {
        dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        breakStart: { type: String },
        breakEnd: { type: String },
      },
    ],
    exceptions: [
      {
        date: { type: Date, required: true },
        type: { type: String, enum: EXCEPTION_TYPES, required: true },
        startTime: { type: String },
        endTime: { type: String },
      },
    ],
    slotDurationMinutes: { type: Number, default: 20, min: 5, max: 240 },
    maxAppointmentsPerDay: { type: Number, min: 1 },
  },
  { timestamps: true },
);

DoctorProfileSchema.index({ city: 1, specialization: 1 });

export const DoctorProfile: Model<IDoctorProfile> =
  models.DoctorProfile || model<IDoctorProfile>("DoctorProfile", DoctorProfileSchema);
