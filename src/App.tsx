import React, { useState, useEffect, useMemo } from 'react';
import { SignedIn, SignedOut, UserButton } from '@clerk/clerk-react';
import { Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, Code2, Network, Plus, Settings, Search, CheckCircle2, Circle, Clock, 
  ExternalLink, ChevronRight, FileText, Link as LinkIcon, PlusCircle, Trash2, Sparkles, 
  BookOpen, BarChart3, Zap, Target, Layers, MoreVertical, Calendar, ArrowUpRight, 
  Code, FileCode, MessageSquare, Share2, Download, Sun, Moon, Menu, X, Pencil
} from 'lucide-react';
import { cn } from './lib/utils';
import { Task, TabType, TaskStatus, TaskCategory, DSAQuestion } from './types';
import Markdown from 'react-markdown';
import { SyncClerkProfile } from './components/SyncClerkProfile';
import { useWorkspaceApi } from './hooks/useWorkspaceApi';

const DSA_TOPIC_CHOICES = [
  'Arrays',
  'Strings',
  'Linked Lists',
  'Stacks',
  'Queues',
  'Trees',
  'Binary Trees',
  'Binary Search Trees',
  'Graphs',
  'Hashing/Hash Tables',
  'Heaps/Priority Queues',
  'Tries',
  'Searching',
  'Sorting',
  'Recursion',
  'Dynamic Programming',
  'Greedy Algorithms',
  'Backtracking',
  'Divide and Conquer',
  'Sliding Window',
  'Two Pointers',
  'Graph Algorithms',
  'Segment Trees',
  'Fenwick Trees',
  'Bit Manipulation',
  'Union-Find',
] as const;

// --- Types Expansion ---
interface SkillPage {
  id: string;
  title: string;
  content: string;
  type: 'note' | 'code' | 'resource';
  createdAt: number;
}

// --- Reusable UI Components ---

const SidebarItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) => (
  <button
    onClick={onClick}
    className={cn(
      "w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md transition-all duration-200 group relative",
      active ? "text-[var(--text-primary)] bg-black/5 dark:bg-white/5" : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-black/[0.02] dark:hover:bg-white/[0.02]"
    )}
  >
    <Icon size={16} className={cn("transition-colors", active ? "text-[var(--text-primary)]" : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]")} />
    <span className="text-[13px] font-medium tracking-tight">{label}</span>
    {active && (
      <motion.div layoutId="sidebar-active" className="absolute left-0 w-0.5 h-4 bg-[var(--text-primary)] rounded-full" />
    )}
  </button>
);

const BentoCard = ({ children, className, title, icon: Icon, subtitle }: { children: React.ReactNode, className?: string, title?: string, icon?: any, subtitle?: string }) => (
  <div className={cn("glass-card rounded-xl p-4 flex flex-col gap-3", className)}>
    {(title || Icon) && (
      <div className="flex items-center justify-between">
        <div className="flex flex-col">
          {title && <span className="mono-label">{title}</span>}
          {subtitle && <span className="text-[11px] text-[var(--text-muted)] font-medium">{subtitle}</span>}
        </div>
        {Icon && <Icon size={14} className="text-[var(--text-muted)]" />}
      </div>
    )}
    <div className="flex-1">{children}</div>
  </div>
);

const Badge = ({ children, variant = 'default' }: { children: React.ReactNode, variant?: 'default' | 'success' | 'warning' | 'info' | 'destructive' | 'purple' }) => {
  const variants = {
    default: "bg-black/5 dark:bg-white/5 text-[var(--text-muted)] border-[var(--border-muted)]",
    success: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    info: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    destructive: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    purple: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
  };
  return (
    <span className={cn("px-1.5 py-0.5 rounded border text-[9px] font-bold uppercase tracking-wider", variants[variant])}>
      {children}
    </span>
  );
};

// --- Main Application ---

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('progress');
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [dsaSearch, setDsaSearch] = useState('');
  const [dsaTopic, setDsaTopic] = useState<string>('All');
  const [dsaDifficulty, setDsaDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [dsaView, setDsaView] = useState<'default' | 'cards'>('default');
  const [editingDsa, setEditingDsa] = useState<{
    id: string;
    title: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    problemUrl: string;
    topic: string;
    description: string;
    approach: string;
    codeSolution: string;
  } | null>(null);
  const [viewingDsa, setViewingDsa] = useState<DSAQuestion | null>(null);
  const {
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
    persistSkillPages,
  } = useWorkspaceApi();
  
  // Modal States
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [isAddingDSA, setIsAddingDSA] = useState(false);
  const [isAddingSysDesign, setIsAddingSysDesign] = useState(false);
  const [isAddingSkill, setIsAddingSkill] = useState(false);
  const [isAddingPage, setIsAddingPage] = useState<{ skillId: string } | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('nexus_theme') as 'light' | 'dark' || 'dark';
    }
    return 'dark';
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('nexus_theme', theme);
  }, [theme]);

  // Reset selected page when switching tabs
  useEffect(() => {
    setSelectedPageId(null);
  }, [activeTab]);

  const toggleTaskStatus = (id: string) => {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;
    const statuses: TaskStatus[] = ['Todo', 'In Progress', 'Completed'];
    const next = statuses[(statuses.indexOf(t.status) + 1) % 3];
    void patchTask(id, { status: next });
  };

  const activeSkill = useMemo(() => 
    customSkills.find(s => s.id === activeTab), 
  [customSkills, activeTab]);

  const selectedPage = useMemo(() => 
    activeSkill?.pages?.find((p: any) => p.id === selectedPageId),
  [activeSkill, selectedPageId]);

  const filteredDsa = useMemo(() => {
    const s = dsaSearch.trim().toLowerCase();
    return dsaQuestions.filter((q) => {
      if (dsaDifficulty !== 'All' && q.difficulty !== dsaDifficulty) return false;
      if (dsaTopic !== 'All' && (q.topic ?? '').trim() !== dsaTopic) return false;
      if (!s) return true;
      const hay = [q.title, q.description, q.topic ?? '', q.problemUrl ?? ''].join(' ').toLowerCase();
      return hay.includes(s);
    });
  }, [dsaQuestions, dsaDifficulty, dsaTopic, dsaSearch]);

  return (
    <>
      <SignedOut>
        <Navigate to="/sign-in" replace />
      </SignedOut>
      <SignedIn>
        <SyncClerkProfile />
        {!hydrated && (
          <div className="fixed top-14 left-1/2 -translate-x-1/2 z-[60] px-3 py-1.5 rounded-md text-[11px] font-medium bg-[var(--text-primary)] text-[var(--bg)] shadow-lg">
            Loading workspace…
          </div>
        )}
        <div className="flex h-screen w-full overflow-hidden font-sans">
      {/* Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 glass-sidebar p-4 flex flex-col gap-8 transition-transform duration-300 lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 px-2">
            <div className="w-7 h-7 rounded-md bg-[var(--text-primary)] flex items-center justify-center shadow-sm">
              <Sparkles className="text-[var(--bg)]" size={14} />
            </div>
            <h1 className="font-bold text-base tracking-tight">Nexus</h1>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar pr-1">
          <nav className="space-y-0.5">
            <div className="mb-2 px-3 mono-label">Core</div>
            <SidebarItem icon={LayoutDashboard} label="Dashboard" active={activeTab === 'progress'} onClick={() => setActiveTab('progress')} />
            <SidebarItem icon={Code2} label="DSA Lab" active={activeTab === 'dsa'} onClick={() => setActiveTab('dsa')} />
            <SidebarItem icon={Network} label="System Arch" active={activeTab === 'system-design'} onClick={() => setActiveTab('system-design')} />
            
            <div className="mt-8 mb-2 px-3 mono-label">Domains</div>
            {customSkills.map(skill => (
              <SidebarItem key={skill.id} icon={Zap} label={skill.name} active={activeTab === skill.id} onClick={() => setActiveTab(skill.id)} />
            ))}
            <button onClick={() => setIsAddingSkill(true)} className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all text-[13px] font-medium group">
              <PlusCircle size={16} className="group-hover:scale-110 transition-transform" /> Add Domain
            </button>
          </nav>
        </div>

        <div className="mt-auto pt-4 border-t border-[var(--border-muted)]">
          <SidebarItem icon={Settings} label="Preferences" active={false} onClick={() => {}} />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative flex flex-col custom-scrollbar lg:pl-64">
        <header className="sticky top-0 z-10 glass-header px-4 lg:px-6 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 -ml-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]">
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2 text-[var(--text-muted)] text-xs hidden sm:flex">
              <span className="hover:text-[var(--text-primary)] cursor-pointer transition-colors">Workspace</span>
              <ChevronRight size={12} />
              <span className="text-[var(--text-primary)] font-medium capitalize">{activeTab.replace('-', ' ')}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 lg:gap-3">
            <div className="relative group hidden md:block">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--text-primary)] transition-colors" size={14} />
              <input type="text" placeholder="Quick search..." className="pro-input rounded-md pl-8 pr-3 py-1.5 text-[12px] w-48 focus:w-64" />
            </div>
            <UserButton
              afterSignOutUrl="/sign-in"
              appearance={{
                elements: { avatarBox: 'w-8 h-8 rounded-md' },
              }}
            />
            <button 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="p-2 rounded-md hover:bg-black/5 dark:hover:bg-white/5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all"
              title="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button 
              onClick={() => {
                if (activeTab === 'progress') setIsAddingTask(true);
                else if (activeTab === 'dsa') setIsAddingDSA(true);
                else if (activeTab === 'system-design') setIsAddingSysDesign(true);
                else if (activeSkill) setIsAddingPage({ skillId: activeSkill.id });
              }}
              className="bg-[var(--text-primary)] text-[var(--bg)] px-3 py-1.5 rounded-md text-[12px] font-bold flex items-center gap-1.5 hover:opacity-90 transition-all active:scale-95 shadow-sm"
            >
              <Plus size={14} /> <span className="hidden xs:inline">New</span>
            </button>
          </div>
        </header>

        <div className="p-6 max-w-7xl mx-auto w-full">
          <AnimatePresence mode="wait">
            {activeTab === 'progress' && (
              <motion.div key="progress" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-6">
                {/* Bento Grid Stats */}
                <div className="bento-grid">
                  <BentoCard className="col-span-12 md:col-span-6" title="Focus Area" icon={Target}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                        <Clock className="text-blue-600 dark:text-blue-400" size={18} />
                      </div>
                      <div>
                        <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">{tasks.filter(t => t.status === 'In Progress').length}</div>
                        <div className="mono-label !text-[8px]">Active Sprints</div>
                      </div>
                    </div>
                  </BentoCard>

                  <BentoCard className="col-span-12 md:col-span-6" title="Completion" icon={Layers}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                        <CheckCircle2 className="text-emerald-600 dark:text-emerald-400" size={18} />
                      </div>
                      <div>
                        <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">{tasks.filter(t => t.status === 'Completed').length}</div>
                        <div className="mono-label !text-[8px]">Verified Tasks</div>
                      </div>
                    </div>
                  </BentoCard>

                  {/* Task Table Card */}
                  <BentoCard className="col-span-12" title="Sprint Backlog" icon={Calendar}>
                    <div className="overflow-x-auto -mx-4 mt-2">
                      <table className="w-full text-left border-collapse min-w-[600px]">
                        <thead>
                          <tr className="text-[var(--text-muted)] text-[9px] font-bold uppercase tracking-[0.2em] border-b border-[var(--border-muted)]">
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Identifier</th>
                            <th className="px-4 py-3">Domain</th>
                            <th className="px-4 py-3 text-right">Control</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.02] dark:divide-white/[0.02]">
                          {tasks.map(task => (
                            <tr key={task.id} className="group hover:bg-black/[0.01] dark:hover:bg-white/[0.01] transition-colors">
                              <td className="px-4 py-3">
                                <button onClick={() => toggleTaskStatus(task.id)} className={cn(
                                  "flex items-center gap-2 text-[11px] font-semibold transition-all",
                                  task.status === 'Completed' ? "text-emerald-500 dark:text-emerald-400" : task.status === 'In Progress' ? "text-blue-500 dark:text-blue-400" : "text-[var(--text-muted)]"
                                )}>
                                  {task.status === 'Completed' ? <CheckCircle2 size={12} /> : task.status === 'In Progress' ? <Clock size={12} /> : <Circle size={12} />}
                                  {task.status}
                                </button>
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-[13px] font-medium text-[var(--text-primary)]">{task.title}</div>
                                <div className="text-[11px] text-[var(--text-muted)] line-clamp-1">{task.description}</div>
                              </td>
                              <td className="px-4 py-3">
                                <Badge variant={task.category === 'DSA' ? 'info' : task.category === 'System Design' ? 'warning' : 'purple'}>{task.category}</Badge>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  {task.resourceLink && <a href={task.resourceLink} target="_blank" rel="noreferrer" className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all"><ExternalLink size={12} /></a>}
                                  <button type="button" onClick={() => void removeTask(task.id)} className="p-1.5 rounded-md hover:bg-red-500/10 text-[var(--text-muted)] hover:text-red-500 transition-all"><Trash2 size={12} /></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </BentoCard>
                </div>
              </motion.div>
            )}

            {activeTab === 'dsa' && (
              <motion.div key="dsa" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4">
                <div className="glass-card rounded-xl p-4 flex flex-col gap-3">
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" size={14} />
                      <input
                        value={dsaSearch}
                        onChange={(e) => setDsaSearch(e.target.value)}
                        placeholder="Search title, topic, URL..."
                        className="w-full pro-input rounded-md pl-8 pr-3 py-2 text-[12px]"
                      />
                    </div>
                    <div>
                      <select
                        value={dsaTopic}
                        onChange={(e) => setDsaTopic(e.target.value)}
                        className="w-full pro-input rounded-md px-3 py-2 text-[12px]"
                      >
                        <option value="All">All topics</option>
                        {DSA_TOPIC_CHOICES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <select
                        value={dsaDifficulty}
                        onChange={(e) => setDsaDifficulty(e.target.value as any)}
                        className="w-full pro-input rounded-md px-3 py-2 text-[12px]"
                      >
                        <option value="All">All difficulties</option>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] text-[var(--text-muted)] font-medium">
                      Showing <span className="text-[var(--text-primary)]">{filteredDsa.length}</span> of{' '}
                      <span className="text-[var(--text-primary)]">{dsaQuestions.length}</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-md border border-[var(--border-muted)] overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setDsaView('default')}
                          className={cn(
                            'px-2.5 py-1.5 text-[11px] font-semibold transition-colors',
                            dsaView === 'default'
                              ? 'bg-black/5 dark:bg-white/10 text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          )}
                        >
                          Default
                        </button>
                        <button
                          type="button"
                          onClick={() => setDsaView('cards')}
                          className={cn(
                            'px-2.5 py-1.5 text-[11px] font-semibold transition-colors border-l border-[var(--border-muted)]',
                            dsaView === 'cards'
                              ? 'bg-black/5 dark:bg-white/10 text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          )}
                        >
                          Cards
                        </button>
                      </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDsaSearch('');
                        setDsaTopic('All');
                        setDsaDifficulty('All');
                        setDsaView('default');
                      }}
                      className="text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                    >
                      Clear
                    </button>
                    </div>
                  </div>
                </div>

                {dsaView === 'default' ? (
                  <div className="grid grid-cols-1 gap-4 min-w-0 w-full">
                    {filteredDsa.map((q) => (
                      <BentoCard key={q.id} className="group overflow-hidden flex flex-col min-w-0">
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-3">
                            <h3 className="text-sm font-bold tracking-tight">{q.title}</h3>
                            <Badge
                              variant={
                                q.difficulty === 'Hard'
                                  ? 'destructive'
                                  : q.difficulty === 'Medium'
                                    ? 'warning'
                                    : 'success'
                              }
                            >
                              {q.difficulty}
                            </Badge>
                            {q.topic && <Badge variant="purple">{q.topic}</Badge>}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setEditingDsa({
                                  id: q.id,
                                  title: q.title,
                                  difficulty: q.difficulty,
                                  problemUrl: q.problemUrl ?? '',
                                  topic: q.topic ?? '',
                                  description: q.description ?? '',
                                  approach: q.approach ?? '',
                                  codeSolution: q.codeSolution ?? '',
                                })
                              }
                              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                              title="Edit"
                            >
                              <Pencil size={14} />
                            </button>
                            {q.problemUrl && (
                              <a
                                href={q.problemUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                                title="Open problem"
                              >
                                <ExternalLink size={14} />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => void removeDsa(q.id)}
                              className="text-[var(--text-muted)] hover:text-red-500 transition-colors"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4 min-w-0 w-full">
                          <div className="space-y-4 min-w-0">
                            <div className="text-[12px] text-[var(--text-muted)] leading-relaxed whitespace-pre-wrap">{q.description}</div>
                            <div className="bg-black/5 dark:bg-white/[0.02] rounded-lg p-4 border border-[var(--border-muted)] min-w-0">
                              <div className="mono-label mb-2 flex items-center gap-2">
                                <Target size={10} /> Strategy
                              </div>
                              <div className="text-[11px] text-[var(--text-primary)] opacity-80 leading-relaxed whitespace-pre-wrap">
                                {q.approach}
                              </div>
                            </div>
                          </div>
                          <div className="code-block w-full min-w-0 rounded-xl overflow-hidden shadow-inner flex flex-col relative bg-[#272822] dark:bg-[#1e1e1e]">
                            <pre className="p-5 font-mono text-[13px] leading-relaxed custom-scrollbar overflow-x-auto text-[#f8f8f2] flex-1 min-w-0">{q.codeSolution}</pre>
                          </div>
                        </div>
                      </BentoCard>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {filteredDsa.map((q) => {
                      const desc = (q.description ?? '').trim();
                      const shortDesc = desc.length > 30 ? `${desc.slice(0, 30)}…` : desc;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => setViewingDsa(q)}
                          className="glass-card rounded-xl p-4 text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.05] transition-colors border border-transparent hover:border-[var(--border-muted)]"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-[13px] font-bold tracking-tight text-[var(--text-primary)] truncate">
                                {q.title}
                              </div>
                              <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                                {shortDesc || '—'}
                              </div>
                            </div>
                            {q.problemUrl && (
                              <a
                                href={q.problemUrl}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="p-1.5 rounded-md hover:bg-black/5 dark:hover:bg-white/5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all shrink-0"
                                title="Open problem"
                              >
                                <ExternalLink size={14} />
                              </a>
                            )}
                          </div>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <Badge
                              variant={
                                q.difficulty === 'Hard'
                                  ? 'destructive'
                                  : q.difficulty === 'Medium'
                                    ? 'warning'
                                    : 'success'
                              }
                            >
                              {q.difficulty}
                            </Badge>
                            {q.topic && <Badge variant="purple">{q.topic}</Badge>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === 'system-design' && (
              <motion.div key="sys-design" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {systemDesignNotes.map(note => (
                  <BentoCard key={note.id} className="flex flex-col">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-sm font-bold tracking-tight">{note.title}</h3>
                      <button type="button" onClick={() => void removeSystemNote(note.id)} className="text-[var(--text-muted)] hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
                    </div>
                    <div className="prose dark:prose-invert prose-xs max-w-none text-[var(--text-muted)] text-[12px] leading-relaxed flex-1">
                      <Markdown>{note.content}</Markdown>
                    </div>
                    {note.images && note.images.length > 0 && (
                      <div className="grid grid-cols-2 gap-2 mt-4">
                        {note.images.map((img, i) => (
                          <div key={i} className="aspect-video rounded-lg overflow-hidden border border-[var(--border-muted)] relative group">
                            <img src={img} alt="System Diagram" className="w-full h-full object-cover transition-transform group-hover:scale-105" referrerPolicy="no-referrer" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <ExternalLink size={14} className="text-white" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {note.pdfLinks.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-[var(--border-muted)]">
                        {note.pdfLinks.map((link, i) => (
                          <a key={i} href={link} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 bg-black/5 dark:bg-white/[0.03] hover:bg-black/10 dark:hover:bg-white/[0.08] px-2.5 py-1.5 rounded text-[10px] font-medium transition-all border border-[var(--border-muted)] group">
                            <LinkIcon size={10} className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)]" /> 
                            <span>Reference {i + 1}</span>
                            <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                          </a>
                        ))}
                      </div>
                    )}
                  </BentoCard>
                ))}
              </motion.div>
            )}

            {activeSkill && (
              <motion.div key={activeSkill.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-6">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h2 className="text-xl font-bold tracking-tight">{activeSkill.name}</h2>
                    <p className="text-xs text-[var(--text-muted)] font-medium">Domain-specific knowledge base and resources</p>
                  </div>
                  <button 
                    onClick={() => setIsAddingPage({ skillId: activeSkill.id })}
                    className="bg-[var(--text-primary)] text-[var(--bg)] px-3 py-1.5 rounded-md text-[11px] font-bold flex items-center gap-1.5 transition-all shadow-sm"
                  >
                    <Plus size={12} /> New Page
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Skill Pages List */}
                  <div className="md:col-span-1 space-y-2">
                    {activeSkill.pages?.map((page: any) => (
                      <button 
                        key={page.id}
                        onClick={() => setSelectedPageId(page.id)}
                        className={cn(
                          "w-full text-left p-3 rounded-xl glass-card transition-all group",
                          selectedPageId === page.id ? "bg-black/5 dark:bg-white/[0.08] border-[var(--text-primary)]/20" : "hover:bg-black/[0.02] dark:hover:bg-white/[0.05]"
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            {page.type === 'code' ? <FileCode size={12} className="text-emerald-500" /> : <FileText size={12} className="text-blue-500" />}
                            <span className="text-[13px] font-semibold text-[var(--text-primary)] opacity-80 group-hover:opacity-100 transition-opacity">{page.title}</span>
                          </div>
                          <button 
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const next = activeSkill.pages.filter((p: { id: string }) => p.id !== page.id);
                              void persistSkillPages(activeSkill.id, next);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-500/10 text-[var(--text-muted)] hover:text-red-500 rounded transition-all"
                          >
                            <Trash2 size={10} />
                          </button>
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)] font-medium">Last modified: {new Date(page.createdAt).toLocaleDateString()}</div>
                      </button>
                    ))}
                    {(!activeSkill.pages || activeSkill.pages.length === 0) && (
                      <div className="p-8 rounded-xl border border-dashed border-[var(--border-muted)] flex flex-col items-center justify-center text-center">
                        <Layers size={24} className="text-[var(--text-muted)] opacity-30 mb-2" />
                        <p className="text-[11px] text-[var(--text-muted)] font-medium">No pages found in this domain.<br/>Create one to get started.</p>
                      </div>
                    )}
                  </div>

                  {/* Skill Content Preview / Editor */}
                  <div className="md:col-span-2">
                    {selectedPage ? (
                      <BentoCard className="h-full min-h-[500px] flex flex-col">
                        <div className="flex items-center justify-between mb-6 pb-4 border-b border-[var(--border-muted)]">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "w-8 h-8 rounded-lg flex items-center justify-center border",
                              selectedPage.type === 'code' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400" : "bg-blue-500/10 border-blue-500/20 text-blue-600 dark:text-blue-400"
                            )}>
                              {selectedPage.type === 'code' ? <Code size={16} /> : <FileText size={16} />}
                            </div>
                            <div>
                              <h3 className="text-base font-bold tracking-tight">{selectedPage.title}</h3>
                              <p className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-wider">{selectedPage.type}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button className="p-2 rounded-md hover:bg-black/5 dark:hover:bg-white/5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all"><Share2 size={14} /></button>
                            <button className="p-2 rounded-md hover:bg-black/5 dark:hover:bg-white/5 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-all"><Download size={14} /></button>
                          </div>
                        </div>
                        <div className="prose dark:prose-invert prose-sm max-w-none text-[var(--text-primary)] opacity-80 leading-relaxed custom-scrollbar overflow-y-auto flex-1 min-w-0 w-full">
                          {selectedPage.type === 'code' ? (
                            <div className="code-block w-full min-w-0 rounded-xl overflow-hidden shadow-inner flex flex-col relative bg-[#272822] dark:bg-[#1e1e1e]">
                              <pre className="p-5 font-mono text-[13px] leading-relaxed custom-scrollbar overflow-x-auto text-[#f8f8f2] flex-1 min-w-0">{selectedPage.content}</pre>
                            </div>
                          ) : (
                            <Markdown>{selectedPage.content}</Markdown>
                          )}
                        </div>
                      </BentoCard>
                    ) : (
                      <BentoCard className="h-full min-h-[500px] flex flex-col items-center justify-center text-center opacity-50">
                        <Sparkles size={32} className="text-[var(--text-muted)] opacity-30 mb-4" />
                        <h3 className="text-sm font-bold mb-1">Select a page to view content</h3>
                        <p className="text-xs text-[var(--text-muted)] max-w-xs">Domain pages allow you to store technical documentation, code snippets, and learning resources.</p>
                      </BentoCard>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Compact Modals */}
      <AnimatePresence>
        {isAddingTask && (
          <Modal title="New Sprint Task" onClose={() => setIsAddingTask(false)}>
            <form onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              void (async () => {
                try {
                  await addTask({
                    title: d.get('title') as string,
                    description: (d.get('description') as string) || '',
                    resourceLink: (d.get('resourceLink') as string) || undefined,
                    status: 'Todo',
                    category: d.get('category') as TaskCategory,
                  });
                  setIsAddingTask(false);
                } catch (err) {
                  console.error(err);
                }
              })();
            }} className="space-y-4">
              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Identifier</label>
                <input name="title" required autoFocus placeholder="e.g. Implement Auth Flow" className="w-full pro-input rounded-md px-3 py-2 text-sm" />
              </div>
              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Specifications</label>
                <textarea name="description" placeholder="Technical breakdown..." rows={3} className="w-full pro-input rounded-md px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="mono-label !text-[9px]">Domain</label>
                  <select name="category" className="w-full pro-input rounded-md px-3 py-2 text-sm">
                    <option value="DSA">DSA</option>
                    <option value="System Design">System Design</option>
                    {customSkills.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="mono-label !text-[9px]">Resource</label>
                  <input name="resourceLink" placeholder="URL..." className="w-full pro-input rounded-md px-3 py-2 text-sm" />
                </div>
              </div>
              <button type="submit" className="w-full bg-[var(--text-primary)] text-[var(--bg)] py-2.5 rounded-md text-sm font-bold hover:opacity-90 transition-all shadow-xl">Initialize Task</button>
            </form>
          </Modal>
        )}
        
        {isAddingDSA && (
          <Modal title="Add DSA Record" onClose={() => setIsAddingDSA(false)}>
            <form onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              void (async () => {
                try {
                  await addDsa({
                    title: d.get('title') as string,
                    problemUrl: ((d.get('problemUrl') as string) || '').trim() || undefined,
                    topic: ((d.get('topic') as string) || '').trim() || undefined,
                    description: (d.get('description') as string) || '',
                    approach: (d.get('approach') as string) || '',
                    codeSolution: (d.get('codeSolution') as string) || '',
                    difficulty: d.get('difficulty') as 'Easy' | 'Medium' | 'Hard',
                  });
                  setIsAddingDSA(false);
                } catch (err) {
                  console.error(err);
                }
              })();
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="mono-label !text-[9px]">Problem Title</label>
                  <input name="title" required placeholder="e.g. LRU Cache" className="w-full pro-input rounded-md px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1.5">
                  <label className="mono-label !text-[9px]">Complexity</label>
                  <select name="difficulty" className="w-full pro-input rounded-md px-3 py-2 text-sm">
                    <option value="Easy">Easy</option><option value="Medium">Medium</option><option value="Hard">Hard</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Problem URL</label>
                <input
                  name="problemUrl"
                  placeholder="https://leetcode.com/problems/... or https://practice.geeksforgeeks.org/..."
                  className="w-full pro-input rounded-md px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Topic</label>
                <select name="topic" className="w-full pro-input rounded-md px-3 py-2 text-sm">
                  <option value="">Select topic (optional)</option>
                  {DSA_TOPIC_CHOICES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Problem Statement</label>
                <textarea name="description" placeholder="Describe the constraints..." rows={2} className="w-full pro-input rounded-md px-3 py-2 text-sm" />
              </div>
              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Algorithm Strategy</label>
                <textarea name="approach" placeholder="Step-by-step logic..." rows={2} className="w-full pro-input rounded-md px-3 py-2 text-sm" />
              </div>
              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Implementation (TS/JS)</label>
                <textarea name="codeSolution" placeholder="class Solution { ... }" rows={4} className="w-full pro-input rounded-md px-3 py-2 text-sm font-mono" />
              </div>
              <button type="submit" className="w-full bg-[var(--text-primary)] text-[var(--bg)] py-2.5 rounded-md text-sm font-bold hover:opacity-90 transition-all shadow-xl">Commit Record</button>
            </form>
          </Modal>
        )}

        {editingDsa && (
          <Modal title="Edit DSA Record" onClose={() => setEditingDsa(null)}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const s = editingDsa;
                void (async () => {
                  try {
                    await updateDsa(s.id, {
                      title: s.title,
                      difficulty: s.difficulty,
                      problemUrl: s.problemUrl.trim() || undefined,
                      topic: s.topic.trim() || undefined,
                      description: s.description,
                      approach: s.approach,
                      codeSolution: s.codeSolution,
                    });
                    setEditingDsa(null);
                  } catch (err) {
                    console.error(err);
                  }
                })();
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="mono-label !text-[9px]">Problem Title</label>
                  <input
                    value={editingDsa.title}
                    onChange={(e) => setEditingDsa((p) => (p ? { ...p, title: e.target.value } : p))}
                    required
                    className="w-full pro-input rounded-md px-3 py-2 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="mono-label !text-[9px]">Complexity</label>
                  <select
                    value={editingDsa.difficulty}
                    onChange={(e) =>
                      setEditingDsa((p) =>
                        p ? { ...p, difficulty: e.target.value as 'Easy' | 'Medium' | 'Hard' } : p
                      )
                    }
                    className="w-full pro-input rounded-md px-3 py-2 text-sm"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Problem URL</label>
                <input
                  value={editingDsa.problemUrl}
                  onChange={(e) => setEditingDsa((p) => (p ? { ...p, problemUrl: e.target.value } : p))}
                  placeholder="https://leetcode.com/problems/... or https://practice.geeksforgeeks.org/..."
                  className="w-full pro-input rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Topic</label>
                <select
                  value={editingDsa.topic}
                  onChange={(e) => setEditingDsa((p) => (p ? { ...p, topic: e.target.value } : p))}
                  className="w-full pro-input rounded-md px-3 py-2 text-sm"
                >
                  <option value="">Select topic (optional)</option>
                  {DSA_TOPIC_CHOICES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Problem Statement</label>
                <textarea
                  value={editingDsa.description}
                  onChange={(e) => setEditingDsa((p) => (p ? { ...p, description: e.target.value } : p))}
                  rows={2}
                  className="w-full pro-input rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Algorithm Strategy</label>
                <textarea
                  value={editingDsa.approach}
                  onChange={(e) => setEditingDsa((p) => (p ? { ...p, approach: e.target.value } : p))}
                  rows={2}
                  className="w-full pro-input rounded-md px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Implementation (TS/JS)</label>
                <textarea
                  value={editingDsa.codeSolution}
                  onChange={(e) => setEditingDsa((p) => (p ? { ...p, codeSolution: e.target.value } : p))}
                  rows={4}
                  className="w-full pro-input rounded-md px-3 py-2 text-sm font-mono"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[var(--text-primary)] text-[var(--bg)] py-2.5 rounded-md text-sm font-bold hover:opacity-90 transition-all shadow-xl"
              >
                Save Changes
              </button>
            </form>
          </Modal>
        )}

        {viewingDsa && (
          <Modal title={viewingDsa.title} onClose={() => setViewingDsa(null)}>
            <div className="space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar pr-2">
              <div className="flex items-center gap-3">
                <Badge
                  variant={
                    viewingDsa.difficulty === 'Hard'
                      ? 'destructive'
                      : viewingDsa.difficulty === 'Medium'
                        ? 'warning'
                        : 'success'
                  }
                >
                  {viewingDsa.difficulty}
                </Badge>
                {viewingDsa.topic && <Badge variant="purple">{viewingDsa.topic}</Badge>}
                {viewingDsa.problemUrl && (
                  <a
                    href={viewingDsa.problemUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-[11px] font-bold text-blue-500 hover:text-blue-600 transition-colors"
                  >
                    <ExternalLink size={12} /> Problem Link
                  </a>
                )}
              </div>

              <div className="space-y-2">
                <h4 className="mono-label !text-[10px]">Problem Statement</h4>
                <div className="text-[13px] text-[var(--text-primary)] opacity-80 leading-relaxed whitespace-pre-wrap">
                  {viewingDsa.description}
                </div>
              </div>

              <div className="bg-black/5 dark:bg-white/[0.02] rounded-xl p-4 border border-[var(--border-muted)]">
                <h4 className="mono-label !text-[10px] mb-3 flex items-center gap-2">
                  <Target size={12} /> Strategic Approach
                </h4>
                <div className="text-[12px] text-[var(--text-primary)] opacity-80 leading-relaxed whitespace-pre-wrap">
                  {viewingDsa.approach}
                </div>
              </div>

              <div className="space-y-2 min-w-0 w-full">
                <div className="flex items-center justify-between">
                  <h4 className="mono-label !text-[10px]">Optimized Implementation</h4>
                  <span className="text-[10px] font-mono text-emerald-500">TypeScript</span>
                </div>
                <div className="code-block w-full min-w-0 rounded-xl overflow-hidden shadow-inner flex flex-col relative bg-[#272822] dark:bg-[#1e1e1e]">
                  <pre className="p-5 font-mono text-[13px] leading-relaxed custom-scrollbar overflow-x-auto text-[#f8f8f2] flex-1 min-w-0">{viewingDsa.codeSolution}</pre>
                </div>
              </div>
              
              <div className="flex justify-end pt-2">
                <button
                  onClick={() => {
                    const q = viewingDsa;
                    setViewingDsa(null);
                    setEditingDsa({
                      id: q.id,
                      title: q.title,
                      difficulty: q.difficulty,
                      problemUrl: q.problemUrl ?? '',
                      topic: q.topic ?? '',
                      description: q.description ?? '',
                      approach: q.approach ?? '',
                      codeSolution: q.codeSolution ?? '',
                    });
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--text-primary)] text-[var(--bg)] hover:opacity-90 transition-all text-xs font-bold"
                >
                  <Pencil size={14} /> Edit Record
                </button>
              </div>
            </div>
          </Modal>
        )}

        {isAddingSysDesign && (
          <Modal title="Architecture Note" onClose={() => setIsAddingSysDesign(false)}>
            <form onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              void (async () => {
                try {
                  await addSystemNote({
                    title: d.get('title') as string,
                    content: (d.get('content') as string) || '',
                    pdfLinks: (d.get('pdfLinks') as string).split(',').filter(Boolean),
                    images: (d.get('images') as string).split(',').filter(Boolean),
                  });
                  setIsAddingSysDesign(false);
                } catch (err) {
                  console.error(err);
                }
              })();
            }} className="space-y-4">
              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Component Name</label>
                <input name="title" required placeholder="e.g. Distributed Rate Limiter" className="w-full pro-input rounded-md px-3 py-2 text-sm" />
              </div>
              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Technical Breakdown (Markdown)</label>
                <textarea name="content" placeholder="Use markdown for structure..." rows={4} className="w-full pro-input rounded-md px-3 py-2 text-sm font-mono" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="mono-label !text-[9px]">Reference Links</label>
                  <input name="pdfLinks" placeholder="Comma separated URLs..." className="w-full pro-input rounded-md px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1.5">
                  <label className="mono-label !text-[9px]">Diagram URLs</label>
                  <input name="images" placeholder="Comma separated URLs..." className="w-full pro-input rounded-md px-3 py-2 text-sm" />
                </div>
              </div>
              <button type="submit" className="w-full bg-[var(--text-primary)] text-[var(--bg)] py-2.5 rounded-md text-sm font-bold hover:opacity-90 transition-all shadow-xl">Save Architecture</button>
            </form>
          </Modal>
        )}

        {isAddingSkill && (
          <Modal title="New Domain" onClose={() => setIsAddingSkill(false)}>
            <form onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              void (async () => {
                try {
                  await addSkill(d.get('name') as string);
                  setIsAddingSkill(false);
                } catch (err) {
                  console.error(err);
                }
              })();
            }} className="space-y-4">
              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Domain Identifier</label>
                <input name="name" required autoFocus placeholder="e.g. Generative AI" className="w-full pro-input rounded-md px-3 py-2 text-sm" />
              </div>
              <button type="submit" className="w-full bg-[var(--text-primary)] text-[var(--bg)] py-2.5 rounded-md text-sm font-bold hover:opacity-90 transition-all shadow-xl">Provision Domain</button>
            </form>
          </Modal>
        )}

        {isAddingPage && (
          <Modal title="New Domain Page" onClose={() => setIsAddingPage(null)}>
            <form onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              const skillId = isAddingPage.skillId;
              const skill = customSkills.find((s) => s.id === skillId);
              if (!skill) {
                setIsAddingPage(null);
                return;
              }
              const newPage: SkillPage = {
                id: crypto.randomUUID(),
                title: d.get('title') as string,
                content: d.get('content') as string,
                type: d.get('type') as 'note' | 'code' | 'resource',
                createdAt: Date.now(),
              };
              void (async () => {
                try {
                  await persistSkillPages(skillId, [...(skill.pages || []), newPage]);
                  setIsAddingPage(null);
                } catch (err) {
                  console.error(err);
                }
              })();
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="mono-label !text-[9px]">Page Title</label>
                  <input name="title" required placeholder="e.g. Transformer Architecture" className="w-full pro-input rounded-md px-3 py-2 text-sm" />
                </div>
                <div className="space-y-1.5">
                  <label className="mono-label !text-[9px]">Type</label>
                  <select name="type" className="w-full pro-input rounded-md px-3 py-2 text-sm">
                    <option value="note">Technical Note</option>
                    <option value="code">Code Snippet</option>
                    <option value="resource">Resource List</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="mono-label !text-[9px]">Content (Markdown)</label>
                <textarea name="content" placeholder="Document your findings..." rows={6} className="w-full pro-input rounded-md px-3 py-2 text-sm font-mono" />
              </div>
              <button type="submit" className="w-full bg-[var(--text-primary)] text-[var(--bg)] py-2.5 rounded-md text-sm font-bold hover:opacity-90 transition-all shadow-xl">Create Page</button>
            </form>
          </Modal>
        )}
      </AnimatePresence>
        </div>
      </SignedIn>
    </>
  );
}

const Modal = ({ children, title, onClose }: { children: React.ReactNode, title: string, onClose: () => void }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm" />
    <motion.div initial={{ opacity: 0, scale: 0.98, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98, y: 10 }} className="relative w-full max-w-lg glass-card rounded-2xl p-6 shadow-2xl">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold tracking-tight">{title}</h3>
        <button onClick={onClose} className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors p-1 hover:bg-black/5 dark:hover:bg-white/5 rounded-full"><Plus size={20} className="rotate-45" /></button>
      </div>
      {children}
    </motion.div>
  </div>
);
