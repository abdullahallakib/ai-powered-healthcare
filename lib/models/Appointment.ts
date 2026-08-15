import { Schema, model, models, type Model, type Document, type Types } from "mongoose";
import {
  APPOINTMENT_STATUS,
  PAYMENT_STATUS,
  CONSULTATION_MODES,
  type AppointmentStatus,
  type PaymentStatus,
  type ConsultationMode,
} from "@/lib/constants";

export interface IRescheduleEntry {
  fromDate: Date;
  fromStartTime: string;
  toDate: Date;
  toStartTime: string;
  changedAt: Date;
  changedBy: Types.ObjectId;
}

export interface IAppointment extends Document {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  doctorId: Types.ObjectId;
  date: Date;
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
    cancelledBy?: Types.ObjectId;
    cancelledAt?: Date;
  };
  rescheduleHistory: IRescheduleEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const AppointmentSchema = new Schema<IAppointment>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctorId: { type: Schema.Types.ObjectId, ref: "DoctorProfile", required: true, index: true },
    date: { type: Date, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    status: {
      type: String,
      enum: APPOINTMENT_STATUS,
      default: "PENDING",
      index: true,
    },
    reason: { type: String, required: true, maxlength: 500 },
    notes: { type: String, maxlength: 2000 },
    consultationMode: { type: String, enum: CONSULTATION_MODES, default: "IN_PERSON" },
    feeSnapshot: { type: Number, required: true, min: 0, default: 0 },
    paymentStatus: { type: String, enum: PAYMENT_STATUS, default: "UNPAID", index: true },
    cancellation: {
      reason: { type: String, maxlength: 500 },
      cancelledBy: { type: Schema.Types.ObjectId, ref: "User" },
      cancelledAt: { type: Date },
    },
    rescheduleHistory: [
      {
        fromDate: { type: Date, required: true },
        fromStartTime: { type: String, required: true },
        toDate: { type: Date, required: true },
        toStartTime: { type: String, required: true },
        changedAt: { type: Date, default: Date.now },
        changedBy: { type: Schema.Types.ObjectId, ref: "User" },
      },
    ],
  },
  { timestamps: true },
);

AppointmentSchema.index({ doctorId: 1, date: 1, startTime: 1 });
AppointmentSchema.index({ patientId: 1, date: -1 });

// DB-level guard against double-booking: only one non-cancelled appointment
// per doctor/date/startTime, even under concurrent requests.
AppointmentSchema.index(
  { doctorId: 1, date: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["PENDING", "CONFIRMED", "COMPLETED"] } },
    name: "doctor_slot_unique_active",
  },
);

export const Appointment: Model<IAppointment> =
  models.Appointment || model<IAppointment>("Appointment", AppointmentSchema);
