import mongoose, { Schema } from 'mongoose';

export type TaskStatus = 'Todo' | 'In Progress' | 'Completed';

export interface IUserTask {
  clerkUserId: string;
  title: string;
  description: string;
  resourceLink?: string;
  status: TaskStatus;
  category: string;
  createdAt: Date;
}

const userTaskSchema = new Schema<IUserTask>(
  {
    clerkUserId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    resourceLink: { type: String },
    status: { type: String, enum: ['Todo', 'In Progress', 'Completed'], required: true },
    category: { type: String, default: 'Other' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const UserTask =
  mongoose.models.UserTask ?? mongoose.model<IUserTask>('UserTask', userTaskSchema);

