import mongoose, { Schema } from 'mongoose';

export interface IUserProfile {
  clerkId: string;
  username: string;
  email: string;
  pfpBase64?: string;
  updatedAt: Date;
}

const userProfileSchema = new Schema<IUserProfile>(
  {
    clerkId: { type: String, required: true, unique: true, index: true },
    username: { type: String, default: '' },
    email: { type: String, default: '' },
    pfpBase64: { type: String },
  },
  { timestamps: true }
);

export const UserProfile =
  mongoose.models.UserProfile ?? mongoose.model<IUserProfile>('UserProfile', userProfileSchema);
