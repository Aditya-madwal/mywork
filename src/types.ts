export type TaskStatus = 'Todo' | 'In Progress' | 'Completed';
export type TaskCategory = 'DSA' | 'System Design' | 'Gen AI' | 'Other';

export interface Task {
  id: string;
  title: string;
  description: string;
  resourceLink?: string;
  status: TaskStatus;
  category: TaskCategory;
  createdAt: number;
}

export interface DSAQuestion {
  id: string;
  title: string;
  problemUrl?: string;
  topic?: string;
  description: string;
  testCase?: string;
  approach: string;
  codeSolution: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  createdAt: number;
}

export interface SystemDesignNote {
  id: string;
  title: string;
  content: string; // Markdown
  pdfLinks: string[];
  images: string[];
  createdAt: number;
}

export interface CustomSkill {
  id: string;
  name: string;
  icon: string;
  pages: {
    id: string;
    title: string;
    content: string;
    type: 'note' | 'code' | 'resource';
    createdAt: number;
  }[];
}

export type TabType = 'progress' | 'dsa' | 'system-design' | string;
