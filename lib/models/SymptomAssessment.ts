import { Schema, model, models, type Model, type Document, type Types } from "mongoose";
import { ASSESSMENT_STATUS, type AssessmentStatus } from "@/lib/constants";

export interface ISymptomAnswer {
  question: string;
  answer: string;
}

export interface ISymptomAssessment extends Document {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  conversationId: Types.ObjectId;
  chiefComplaint: string;
  symptoms: string[];
  duration?: string;
  severity?: string;
  associatedSymptoms: string[];
  answers: ISymptomAnswer[];
  questionCount: number;
  status: AssessmentStatus;
  suggestedSpecialization?: Types.ObjectId;
  summary?: string;
  emergencyFlag: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SymptomAssessmentSchema = new Schema<ISymptomAssessment>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    conversationId: { type: Schema.Types.ObjectId, ref: "Conversation", required: true, index: true },
    chiefComplaint: { type: String, required: true, maxlength: 500 },
    symptoms: { type: [String], default: [] },
    duration: { type: String, maxlength: 200 },
    severity: { type: String, maxlength: 50 },
    associatedSymptoms: { type: [String], default: [] },
    answers: [
      {
        question: { type: String, required: true, maxlength: 500 },
        answer: { type: String, required: true, maxlength: 1000 },
      },
    ],
    questionCount: { type: Number, default: 0 },
    status: { type: String, enum: ASSESSMENT_STATUS, default: "IN_PROGRESS", index: true },
    suggestedSpecialization: { type: Schema.Types.ObjectId, ref: "Specialization" },
    summary: { type: String, maxlength: 4000 },
    emergencyFlag: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const SymptomAssessment: Model<ISymptomAssessment> =
  models.SymptomAssessment || model<ISymptomAssessment>("SymptomAssessment", SymptomAssessmentSchema);
