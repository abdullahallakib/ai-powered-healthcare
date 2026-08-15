import { Schema, model, models, type Model, type Document, type Types } from "mongoose";
import { DOCUMENT_TYPES, DOCUMENT_STATUS, type DocumentType, type DocumentStatus } from "@/lib/constants";

export interface IExtractedMedicine {
  name: string;
  dosage?: string;
  frequency?: string;
  duration?: string;
  instructions?: string;
}

export interface IExtractedReportValue {
  testName: string;
  value?: string;
  referenceRange?: string;
  outOfRange?: boolean;
  note?: string;
}

export interface IHealthDocument extends Document {
  _id: Types.ObjectId;
  patientId: Types.ObjectId;
  type: DocumentType;
  originalFilename: string;
  storedPath: string;
  mimeType: string;
  sizeBytes: number;
  status: DocumentStatus;
  extraction?: {
    medicines?: IExtractedMedicine[];
    reportValues?: IExtractedReportValue[];
    plainExplanation?: string;
    extractionNote?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const HealthDocumentSchema = new Schema<IHealthDocument>(
  {
    patientId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: DOCUMENT_TYPES, required: true },
    originalFilename: { type: String, required: true },
    storedPath: { type: String, required: true, select: false },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    status: { type: String, enum: DOCUMENT_STATUS, default: "PENDING", index: true },
    extraction: {
      medicines: [
        {
          name: String,
          dosage: String,
          frequency: String,
          duration: String,
          instructions: String,
        },
      ],
      reportValues: [
        {
          testName: String,
          value: String,
          referenceRange: String,
          outOfRange: Boolean,
          note: String,
        },
      ],
      plainExplanation: String,
      extractionNote: String,
    },
  },
  { timestamps: true },
);

export const HealthDocument: Model<IHealthDocument> =
  models.HealthDocument || model<IHealthDocument>("HealthDocument", HealthDocumentSchema);
