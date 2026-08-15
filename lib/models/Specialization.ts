import { Schema, model, models, type Model, type Document, type Types } from "mongoose";

export interface ISpecialization extends Document {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  createdAt: Date;
  updatedAt: Date;
}

const SpecializationSchema = new Schema<ISpecialization>(
  {
    name: { type: String, required: true, trim: true, unique: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    description: { type: String, trim: true },
    icon: { type: String, trim: true },
  },
  { timestamps: true },
);

export const Specialization: Model<ISpecialization> =
  models.Specialization || model<ISpecialization>("Specialization", SpecializationSchema);
