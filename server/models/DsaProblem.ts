import mongoose, { Schema } from 'mongoose';

export interface IDsaProblem {
  clerkUserId: string;
  title: string;
  problemUrl?: string;
  topic?: string;
  description: string;
  code: string;
  strategy: string;
  difficulty?: 'Easy' | 'Medium' | 'Hard';
  createdAt: Date;
}

const dsaProblemSchema = new Schema<IDsaProblem>(
  {
    clerkUserId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    problemUrl: { type: String },
    topic: { type: String },
    description: { type: String, default: '' },
    code: { type: String, default: '' },
    strategy: { type: String, default: '' },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'] },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const DsaProblem =
  mongoose.models.DsaProblem ?? mongoose.model<IDsaProblem>('DsaProblem', dsaProblemSchema);
