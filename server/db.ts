import mongoose from 'mongoose';
import { requireEnv } from './env.js';

let connecting: Promise<typeof mongoose> | null = null;

export async function connectDb(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (connecting) return connecting;
  const uri = requireEnv('MONGODB_URI');
  connecting = mongoose.connect(uri);
  try {
    return await connecting;
  } finally {
    connecting = null;
  }
}
