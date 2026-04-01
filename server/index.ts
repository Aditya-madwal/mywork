import './env.js';
import express from 'express';
import cors from 'cors';
import { connectDb } from './db.js';
import { clerkAuthMiddleware } from './middleware/clerkAuth.js';
import { UserProfile } from './models/UserProfile.js';
import { DsaProblem } from './models/DsaProblem.js';
import { SystemDesignProblem } from './models/SystemDesignProblem.js';
import { OtherSkill } from './models/OtherSkill.js';
import type { IOtherSkill } from './models/OtherSkill.js';
import { UserTask } from './models/UserTask.js';
import { requireEnv } from './env.js';

const app = express();
const PORT = Number(process.env.API_PORT) || 3001;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api', clerkAuthMiddleware);

app.put('/api/me', async (req, res) => {
  const userId = req.auth!.userId;
  const { username, email, pfpBase64 } = req.body as {
    username?: string;
    email?: string;
    pfpBase64?: string;
  };
  const doc = await UserProfile.findOneAndUpdate(
    { clerkId: userId } as never,
    {
      $set: {
        clerkId: userId,
        ...(username !== undefined && { username }),
        ...(email !== undefined && { email }),
        ...(pfpBase64 !== undefined && { pfpBase64 }),
      },
    },
    { upsert: true, new: true }
  );
  res.json(doc);
});

app.get('/api/me', async (req, res) => {
  const doc = await UserProfile.findOne({ clerkId: req.auth!.userId } as never).lean();
  res.json(doc ?? null);
});

function toDsaClient(doc: {
  _id: unknown;
  title: string;
  problemUrl?: string;
  topic?: string;
  description: string;
  code: string;
  strategy: string;
  difficulty?: string;
  createdAt: Date;
}) {
  return {
    id: String(doc._id),
    title: doc.title,
    problemUrl: doc.problemUrl,
    topic: doc.topic,
    description: doc.description,
    approach: doc.strategy,
    codeSolution: doc.code,
    difficulty: (doc.difficulty ?? 'Medium') as 'Easy' | 'Medium' | 'Hard',
    createdAt: new Date(doc.createdAt).getTime(),
  };
}

app.get('/api/dsa', async (req, res) => {
  const list = await DsaProblem.find({ clerkUserId: req.auth!.userId } as never)
    .sort({ createdAt: -1 })
    .lean();
  res.json(list.map(toDsaClient));
});

app.post('/api/dsa', async (req, res) => {
  const { title, problemUrl, topic, description, approach, codeSolution, difficulty } = req.body as {
    title: string;
    problemUrl?: string;
    topic?: string;
    description?: string;
    approach?: string;
    codeSolution?: string;
    difficulty?: 'Easy' | 'Medium' | 'Hard';
  };
  if (!title?.trim()) {
    res.status(400).json({ error: 'title is required' });
    return;
  }
  const created = await DsaProblem.create({
    clerkUserId: req.auth!.userId,
    title: title.trim(),
    problemUrl: problemUrl?.trim() || undefined,
    topic: topic?.trim() || undefined,
    description: description ?? '',
    strategy: approach ?? '',
    code: codeSolution ?? '',
    difficulty: difficulty ?? 'Medium',
  });
  res.status(201).json(toDsaClient(created.toObject()));
});

app.patch('/api/dsa/:id', async (req, res) => {
  const { title, problemUrl, topic, description, approach, codeSolution, difficulty } = req.body as Partial<{
    title: string;
    problemUrl: string;
    topic: string;
    description: string;
    approach: string;
    codeSolution: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
  }>;

  const updated = await DsaProblem.findOneAndUpdate(
    { _id: req.params.id, clerkUserId: req.auth!.userId } as never,
    {
      $set: {
        ...(title !== undefined && { title: title.trim() }),
        ...(problemUrl !== undefined && { problemUrl: problemUrl.trim() || undefined }),
        ...(topic !== undefined && { topic: topic.trim() || undefined }),
        ...(description !== undefined && { description }),
        ...(approach !== undefined && { strategy: approach }),
        ...(codeSolution !== undefined && { code: codeSolution }),
        ...(difficulty !== undefined && { difficulty }),
      },
    },
    { new: true } as never
  ).lean();

  if (!updated) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json(toDsaClient(updated));
});

app.delete('/api/dsa/:id', async (req, res) => {
  const r = await DsaProblem.deleteOne({
    _id: req.params.id,
    clerkUserId: req.auth!.userId,
  } as never);
  res.json({ deleted: r.deletedCount > 0 });
});

function toSysClient(doc: {
  _id: unknown;
  title: string;
  description: string;
  code: string;
  strategy: string;
  pdfLinks: string[];
  images: string[];
  createdAt: Date;
}) {
  return {
    id: String(doc._id),
    title: doc.title,
    content: doc.description,
    pdfLinks: doc.pdfLinks ?? [],
    images: doc.images ?? [],
    createdAt: new Date(doc.createdAt).getTime(),
  };
}

app.get('/api/system-design', async (req, res) => {
  const list = await SystemDesignProblem.find({ clerkUserId: req.auth!.userId } as never)
    .sort({ createdAt: -1 })
    .lean();
  res.json(list.map(toSysClient));
});

app.post('/api/system-design', async (req, res) => {
  const { title, content, description, code, strategy, pdfLinks, images } = req.body as {
    title: string;
    content?: string;
    description?: string;
    code?: string;
    strategy?: string;
    pdfLinks?: string[];
    images?: string[];
  };
  if (!title?.trim()) {
    res.status(400).json({ error: 'title is required' });
    return;
  }
  const desc = description ?? content ?? '';
  const strat = strategy ?? '';
  const codeVal = code ?? '';
  const created = await SystemDesignProblem.create({
    clerkUserId: req.auth!.userId,
    title: title.trim(),
    description: desc,
    code: codeVal,
    strategy: strat,
    pdfLinks: pdfLinks ?? [],
    images: images ?? [],
  });
  res.status(201).json(toSysClient(created.toObject()));
});

app.delete('/api/system-design/:id', async (req, res) => {
  const r = await SystemDesignProblem.deleteOne({
    _id: req.params.id,
    clerkUserId: req.auth!.userId,
  } as never);
  res.json({ deleted: r.deletedCount > 0 });
});

function toTaskClient(doc: {
  _id: unknown;
  title: string;
  description: string;
  resourceLink?: string;
  status: 'Todo' | 'In Progress' | 'Completed';
  category: string;
  createdAt: Date;
}) {
  return {
    id: String(doc._id),
    title: doc.title,
    description: doc.description,
    resourceLink: doc.resourceLink,
    status: doc.status,
    category: doc.category,
    createdAt: new Date(doc.createdAt).getTime(),
  };
}

app.get('/api/tasks', async (req, res) => {
  const list = await UserTask.find({ clerkUserId: req.auth!.userId } as never)
    .sort({ createdAt: -1 })
    .lean();
  res.json(list.map(toTaskClient));
});

app.post('/api/tasks', async (req, res) => {
  const { title, description, resourceLink, status, category } = req.body as {
    title: string;
    description?: string;
    resourceLink?: string;
    status?: 'Todo' | 'In Progress' | 'Completed';
    category?: string;
  };
  if (!title?.trim()) {
    res.status(400).json({ error: 'title is required' });
    return;
  }
  const created = await UserTask.create({
    clerkUserId: req.auth!.userId,
    title: title.trim(),
    description: description ?? '',
    resourceLink: resourceLink || undefined,
    status: status ?? 'Todo',
    category: category?.trim() || 'Other',
  });
  res.status(201).json(toTaskClient(created.toObject()));
});

app.patch('/api/tasks/:id', async (req, res) => {
  const { title, description, resourceLink, status, category } = req.body as Partial<{
    title: string;
    description: string;
    resourceLink: string;
    status: 'Todo' | 'In Progress' | 'Completed';
    category: string;
  }>;

  const updated = await UserTask.findOneAndUpdate(
    { _id: req.params.id, clerkUserId: req.auth!.userId } as never,
    {
      $set: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(resourceLink !== undefined && { resourceLink: resourceLink || undefined }),
        ...(status !== undefined && { status }),
        ...(category !== undefined && { category }),
      },
    },
    { new: true } as never
  ).lean();

  if (!updated) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json(toTaskClient(updated));
});

app.delete('/api/tasks/:id', async (req, res) => {
  const r = await UserTask.deleteOne({
    _id: req.params.id,
    clerkUserId: req.auth!.userId,
  } as never);
  res.json({ deleted: r.deletedCount > 0 });
});

function toSkillClient(doc: { _id: unknown; name: string; icon: string; pages: IOtherSkill['pages'] }) {
  return {
    id: String(doc._id),
    name: doc.name,
    icon: doc.icon,
    pages: doc.pages ?? [],
  };
}

app.get('/api/other-skills', async (req, res) => {
  const list = await OtherSkill.find({ clerkUserId: req.auth!.userId } as never)
    .sort({ createdAt: -1 })
    .lean();
  res.json(list.map(toSkillClient));
});

app.post('/api/other-skills', async (req, res) => {
  const { name, icon } = req.body as { name: string; icon?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: 'name is required' });
    return;
  }
  const created = await OtherSkill.create({
    clerkUserId: req.auth!.userId,
    name: name.trim(),
    icon: icon ?? 'Sparkles',
    pages: [],
  });
  res.status(201).json(toSkillClient(created.toObject()));
});

app.patch('/api/other-skills/:id/pages', async (req, res) => {
  const pages = req.body.pages as IOtherSkill['pages'];
  if (!Array.isArray(pages)) {
    res.status(400).json({ error: 'pages array required' });
    return;
  }
  const updated = await OtherSkill.findOneAndUpdate(
    { _id: req.params.id, clerkUserId: req.auth!.userId } as never,
    { $set: { pages } },
    { new: true } as never
  ).lean();
  if (!updated) {
    res.status(404).json({ error: 'Not found' });
    return;
  }
  res.json(toSkillClient(updated));
});

app.delete('/api/other-skills/:id', async (req, res) => {
  const r = await OtherSkill.deleteOne({
    _id: req.params.id,
    clerkUserId: req.auth!.userId,
  } as never);
  res.json({ deleted: r.deletedCount > 0 });
});

async function main() {
  await connectDb();
  requireEnv('CLERK_SECRET_KEY');
  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
