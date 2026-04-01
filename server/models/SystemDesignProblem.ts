import mongoose, { Schema } from 'mongoose';

export interface ISystemDesignProblem {
  clerkUserId: string;
  title: string;
  description: string;
  code: string;
  strategy: string;
  pdfLinks: string[];
  images: string[];
  createdAt: Date;
}

const systemDesignProblemSchema = new Schema<ISystemDesignProblem>(
  {
    clerkUserId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    code: { type: String, default: '' },
    strategy: { type: String, default: '' },
    pdfLinks: { type: [String], default: [] },
    images: { type: [String], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const SystemDesignProblem =
  mongoose.models.SystemDesignProblem ??
  mongoose.model<ISystemDesignProblem>('SystemDesignProblem', systemDesignProblemSchema);
