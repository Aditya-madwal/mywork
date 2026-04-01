import type { RequestHandler } from 'express';
import { verifyToken } from '@clerk/backend';
import { requireEnv } from '../env.js';

declare global {
  namespace Express {
    interface Request {
      auth?: { userId: string };
    }
  }
}

export const clerkAuthMiddleware: RequestHandler = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid Authorization header' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing token' });
    return;
  }
  try {
    const payload = await verifyToken(token, {
      secretKey: requireEnv('CLERK_SECRET_KEY'),
    });
    const userId = payload.sub;
    if (!userId) {
      res.status(401).json({ error: 'Invalid token payload' });
      return;
    }
    req.auth = { userId };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};
