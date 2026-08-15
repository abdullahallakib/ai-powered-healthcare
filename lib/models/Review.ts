import { Schema, model, models, type Model, type Document, type Types } from "mongoose";

export interface IReview extends Document {
  _id: Types.ObjectId;
  appointmentId: Types.ObjectId;
  patientId: Types.ObjectId;
  doctorId: Types.ObjectId;
  rating: number;
  comment?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    appointmentId: { type: Schema.Types.ObjectId, ref: "Appointment", required: true, unique: true },
    patientId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctorId: { type: Schema.Types.ObjectId, ref: "DoctorProfile", required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, maxlength: 2000, trim: true },
  },
  { timestamps: true },
);

ReviewSchema.index({ doctorId: 1, createdAt: -1 });

export const Review: Model<IReview> =
  models.Review || model<IReview>("Review", ReviewSchema);
