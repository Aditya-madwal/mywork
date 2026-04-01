import mongoose, { Schema } from 'mongoose';

const skillPageSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    content: { type: String, default: '' },
    type: { type: String, enum: ['note', 'code', 'resource'], required: true },
    createdAt: { type: Number, required: true },
  },
  { _id: false }
);

export interface IOtherSkill {
  clerkUserId: string;
  name: string;
  icon: string;
  pages: {
    id: string;
    title: string;
    content: string;
    type: 'note' | 'code' | 'resource';
    createdAt: number;
  }[];
  createdAt: Date;
}

const otherSkillSchema = new Schema<IOtherSkill>(
  {
    clerkUserId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    icon: { type: String, default: 'Sparkles' },
    pages: { type: [skillPageSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: true } }
);

export const OtherSkill =
  mongoose.models.OtherSkill ?? mongoose.model<IOtherSkill>('OtherSkill', otherSkillSchema);
