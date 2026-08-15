import { Schema, model, models, type Model, type Document, type Types } from "mongoose";
import { GENDERS, BLOOD_GROUPS, type Gender, type BloodGroup } from "@/lib/constants";

export interface IPatientProfile extends Document {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  dateOfBirth?: Date;
  gender?: Gender;
  bloodGroup?: BloodGroup;
  emergencyContact?: {
    name?: string;
    phone?: string;
    relation?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const PatientProfileSchema = new Schema<IPatientProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: GENDERS },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, default: "UNKNOWN" },
    emergencyContact: {
      name: { type: String, trim: true },
      phone: { type: String, trim: true },
      relation: { type: String, trim: true },
    },
  },
  { timestamps: true },
);

export const PatientProfile: Model<IPatientProfile> =
  models.PatientProfile || model<IPatientProfile>("PatientProfile", PatientProfileSchema);
