import { useAuth } from '@clerk/clerk-react';
import { useCallback, useEffect, useState } from 'react';
import type { CustomSkill, DSAQuestion, SystemDesignNote, Task } from '../types';

type NewDsaInput = {
  title: string;
  problemUrl?: string;
  topic?: string;
  description: string;
  approach: string;
  codeSolution: string;
  difficulty: DSAQuestion['difficulty'];
};

type PatchDsaInput = Partial<
  Pick<DSAQuestion, 'title' | 'problemUrl' | 'topic' | 'description' | 'approach' | 'codeSolution' | 'difficulty'>
>;

type NewSysInput = {
  title: string;
  content: string;
  pdfLinks: string[];
  images: string[];
};

type NewTaskInput = {
  title: string;
  description: string;
  resourceLink?: string;
  status: Task['status'];
  category: Task['category'];
};

export function useWorkspaceApi() {
  const { getToken, isLoaded, userId } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [dsaQuestions, setDsaQuestions] = useState<DSAQuestion[]>([]);
  const [systemDesignNotes, setSystemDesignNotes] = useState<SystemDesignNote[]>([]);
  const [customSkills, setCustomSkills] = useState<CustomSkill[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const authHeaders = useCallback(async () => {
    const token = await getToken();
    if (!token) return null;
    return { Authorization: `Bearer ${token}` } as Record<string, string>;
  }, [getToken]);

  useEffect(() => {
    if (!isLoaded || !userId) {
      setHydrated(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const headers = await authHeaders();
      if (!headers) return;
      try {
        const [tasksRes, dsaRes, sysRes, skillsRes] = await Promise.all([
          fetch('/api/tasks', { headers }),
          fetch('/api/dsa', { headers }),
          fetch('/api/system-design', { headers }),
          fetch('/api/other-skills', { headers }),
        ]);
        if (!tasksRes.ok || !dsaRes.ok || !sysRes.ok || !skillsRes.ok) throw new Error('Failed to load workspace');
        const [tasksJson, dsa, sys, skills] = await Promise.all([
          tasksRes.json(),
          dsaRes.json(),
          sysRes.json(),
          skillsRes.json(),
        ]);
        if (!cancelled) {
          setTasks(tasksJson);
          setDsaQuestions(dsa);
          setSystemDesignNotes(sys);
          setCustomSkills(skills);
          setHydrated(true);
        }
      } catch (e) {
        console.error(e);
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoaded, userId, authHeaders]);

  const addTask = useCallback(
    async (input: NewTaskInput) => {
      const headers = await authHeaders();
      if (!headers) return;
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (!res.ok) throw new Error('Failed to save task');
      const created = (await res.json()) as Task;
      setTasks((prev) => [created, ...prev]);
    },
    [authHeaders]
  );

  const patchTask = useCallback(
    async (
      id: string,
      patch: Partial<Pick<Task, 'title' | 'description' | 'resourceLink' | 'status' | 'category'>>
    ) => {
      const headers = await authHeaders();
      if (!headers) return;
      const res = await fetch(`/api/tasks/${id}`, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('Failed to update task');
      const updated = (await res.json()) as Task;
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
    },
    [authHeaders]
  );

  const removeTask = useCallback(
    async (id: string) => {
      const headers = await authHeaders();
      if (!headers) return;
      const res = await fetch(`/api/tasks/${id}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Failed to delete task');
      setTasks((prev) => prev.filter((t) => t.id !== id));
    },
    [authHeaders]
  );

  const addDsa = useCallback(
    async (input: NewDsaInput) => {
      const headers = await authHeaders();
      if (!headers) return;
      const res = await fetch('/api/dsa', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: input.title,
          problemUrl: input.problemUrl,
          topic: input.topic,
          description: input.description,
          approach: input.approach,
          codeSolution: input.codeSolution,
          difficulty: input.difficulty,
        }),
      });
      if (!res.ok) throw new Error('Failed to save DSA problem');
      const created = (await res.json()) as DSAQuestion;
      setDsaQuestions((prev) => [created, ...prev]);
    },
    [authHeaders]
  );

  const updateDsa = useCallback(
    async (id: string, patch: PatchDsaInput) => {
      const headers = await authHeaders();
      if (!headers) return;
      const res = await fetch(`/api/dsa/${id}`, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error('Failed to update DSA problem');
      const updated = (await res.json()) as DSAQuestion;
      setDsaQuestions((prev) => prev.map((q) => (q.id === id ? updated : q)));
    },
    [authHeaders]
  );

  const removeDsa = useCallback(
    async (id: string) => {
      const headers = await authHeaders();
      if (!headers) return;
      const res = await fetch(`/api/dsa/${id}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Failed to delete DSA problem');
      setDsaQuestions((prev) => prev.filter((x) => x.id !== id));
    },
    [authHeaders]
  );

  const addSystemNote = useCallback(
    async (input: NewSysInput) => {
      const headers = await authHeaders();
      if (!headers) return;
      const res = await fetch('/api/system-design', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: input.title,
          content: input.content,
          pdfLinks: input.pdfLinks,
          images: input.images,
        }),
      });
      if (!res.ok) throw new Error('Failed to save system design note');
      const created = (await res.json()) as SystemDesignNote;
      setSystemDesignNotes((prev) => [created, ...prev]);
    },
    [authHeaders]
  );

  const removeSystemNote = useCallback(
    async (id: string) => {
      const headers = await authHeaders();
      if (!headers) return;
      const res = await fetch(`/api/system-design/${id}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Failed to delete note');
      setSystemDesignNotes((prev) => prev.filter((x) => x.id !== id));
    },
    [authHeaders]
  );

  const addSkill = useCallback(
    async (name: string) => {
      const headers = await authHeaders();
      if (!headers) return;
      const res = await fetch('/api/other-skills', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error('Failed to create domain');
      const created = (await res.json()) as CustomSkill;
      setCustomSkills((prev) => [...prev, created]);
    },
    [authHeaders]
  );

  const removeSkill = useCallback(
    async (id: string) => {
      const headers = await authHeaders();
      if (!headers) return;
      const res = await fetch(`/api/other-skills/${id}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Failed to delete domain');
      setCustomSkills((prev) => prev.filter((s) => s.id !== id));
    },
    [authHeaders]
  );

  const persistSkillPages = useCallback(
    async (skillId: string, pages: CustomSkill['pages']) => {
      const headers = await authHeaders();
      if (!headers) return;
      const res = await fetch(`/api/other-skills/${skillId}/pages`, {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ pages }),
      });
      if (!res.ok) throw new Error('Failed to update pages');
      const updated = (await res.json()) as CustomSkill;
      setCustomSkills((prev) => prev.map((s) => (s.id === skillId ? updated : s)));
    },
    [authHeaders]
  );

  return {
    tasks,
    dsaQuestions,
    systemDesignNotes,
    customSkills,
    hydrated,
    addTask,
    patchTask,
    removeTask,
    addDsa,
    updateDsa,
    removeDsa,
    addSystemNote,
    removeSystemNote,
    addSkill,
    removeSkill,
    persistSkillPages,
  };
}
