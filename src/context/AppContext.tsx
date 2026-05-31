import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Subject, Task, Exam, Goal, StudySession, User } from '@/types';
import { supabase } from '@/lib/supabase';

interface AppContextType {
  user: User | null;
  subjects: Subject[];
  tasks: Task[];
  exams: Exam[];
  goals: Goal[];
  studySessions: StudySession[];
  loading: boolean;
  authLoading: boolean;
  currentPage: string;
  sidebarOpen: boolean;
  theme: 'light' | 'dark';
  setCurrentPage: (page: string) => void;
  setSidebarOpen: (open: boolean) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  // Auth
  login: (email: string, password: string) => Promise<{ error: string | null }>;
  register: (email: string, password: string, name: string) => Promise<{ error: string | null }>;
  logout: () => Promise<void>;
  // Subjects
  addSubject: (subject: Omit<Subject, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  updateSubject: (id: string, subject: Partial<Subject>) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;
  // Tasks
  addTask: (task: Omit<Task, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  updateTask: (id: string, task: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  toggleTaskComplete: (id: string) => Promise<void>;
  // Exams
  addExam: (exam: Omit<Exam, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  updateExam: (id: string, exam: Partial<Exam>) => Promise<void>;
  deleteExam: (id: string) => Promise<void>;
  // Goals
  addGoal: (goal: Omit<Goal, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
  updateGoal: (id: string, goal: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  // Study Sessions
  addStudySession: (session: Omit<StudySession, 'id' | 'user_id' | 'created_at'>) => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);



// Local storage helpers
const LS_KEY = 'dsstudy_data';
function loadLocalData() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* empty */ }
  return null;
}
function saveLocalData(data: object) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch { /* empty */ }
}

function generateId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function now() {
  return new Date().toISOString();
}

const DEMO_EMAIL = 'demo@dsstudy.com';
const DEMO_PASSWORD = 'demo123';
const DEMO_NAME = 'Usuário Demo';

function ensureLocalUser(email: string, password: string, name: string) {
  const localUsers = JSON.parse(localStorage.getItem('dsstudy_users') || '[]') as User[];
  let found = localUsers.find(u => u.email === email);
  if (!found) {
    const newUser: User = { id: generateId(), email, name };
    localUsers.push(newUser);
    localStorage.setItem('dsstudy_users', JSON.stringify(localUsers));
    localStorage.setItem(`dsstudy_pwd_${email}`, password);
    found = newUser;
  }
  return found;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [studySessions, setStudySessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [useSupabase, setUseSupabase] = useState(false);

  // Check if Supabase is configured
  const isSupabaseConfigured = () => {
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    return url && !url.includes('placeholder') && key && !key.includes('placeholder');
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem('dsstudy_theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      setTheme(savedTheme);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('dsstudy_theme', theme);
  }, [theme]);

  // Load local data for a user
  const loadLocalUserData = useCallback((userId: string) => {
    const data = loadLocalData();
    if (data && data[userId]) {
      setSubjects(data[userId].subjects || []);
      setTasks(data[userId].tasks || []);
      setExams(data[userId].exams || []);
      setGoals(data[userId].goals || []);
      setStudySessions(data[userId].studySessions || []);
    } else {
      // Seed demo data
      const demoSubjects: Subject[] = [
        { id: generateId(), user_id: userId, name: 'Matemática', color: '#6366f1', description: 'Cálculo e Álgebra', created_at: now() },
        { id: generateId(), user_id: userId, name: 'Física', color: '#f59e0b', description: 'Mecânica Clássica', created_at: now() },
        { id: generateId(), user_id: userId, name: 'Programação', color: '#10b981', description: 'Estruturas de Dados', created_at: now() },
        { id: generateId(), user_id: userId, name: 'Inglês', color: '#ef4444', description: 'Gramática Avançada', created_at: now() },
      ];
      const sub = demoSubjects;
      const demoTasks: Task[] = [
        { id: generateId(), user_id: userId, subject_id: sub[0].id, title: 'Lista de exercícios - Derivadas', description: 'Resolver os exercícios 1-20 do capítulo 5', priority: 'high', status: 'pending', due_date: new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0], estimated_time: 120, pinned: true, created_at: now() },
        { id: generateId(), user_id: userId, subject_id: sub[2].id, title: 'Implementar Árvore Binária', description: 'Implementar insert, delete e search em BST', priority: 'medium', status: 'in_progress', due_date: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0], estimated_time: 180, pinned: false, created_at: now() },
        { id: generateId(), user_id: userId, subject_id: sub[1].id, title: 'Resumo de Leis de Newton', description: 'Fazer resumo dos três capítulos', priority: 'low', status: 'completed', due_date: new Date(Date.now() - 1 * 86400000).toISOString().split('T')[0], estimated_time: 60, pinned: false, created_at: now() },
        { id: generateId(), user_id: userId, subject_id: sub[3].id, title: 'Redação - Essay Writing', description: 'Escrever um essay de 500 palavras', priority: 'medium', status: 'pending', due_date: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0], estimated_time: 90, pinned: false, created_at: now() },
      ];
      const demoExams: Exam[] = [
        { id: generateId(), user_id: userId, subject_id: sub[0].id, title: 'Prova de Cálculo I', exam_date: new Date(Date.now() + 10 * 86400000).toISOString().split('T')[0], location: 'Sala 201', content: 'Derivadas e Integrais', importance: 'high', status: 'scheduled', created_at: now() },
        { id: generateId(), user_id: userId, subject_id: sub[1].id, title: 'Prova de Física II', exam_date: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0], location: 'Auditório B', content: 'Leis de Newton e Gravitação', importance: 'high', status: 'scheduled', created_at: now() },
        { id: generateId(), user_id: userId, subject_id: sub[2].id, title: 'Trabalho Prático', exam_date: new Date(Date.now() + 20 * 86400000).toISOString().split('T')[0], location: 'Lab de Informática', content: 'Implementação de estruturas de dados', importance: 'medium', status: 'scheduled', created_at: now() },
      ];
      const demoGoals: Goal[] = [
        { id: generateId(), user_id: userId, subject_id: null, title: 'Estudar 20h por semana', type: 'time', target: 20, current: 12, period: 'weekly', deadline: null, completed: false, created_at: now() },
        { id: generateId(), user_id: userId, subject_id: sub[0].id, title: 'Concluir 10 tarefas de Mat', type: 'tasks', target: 10, current: 6, period: 'monthly', deadline: null, completed: false, created_at: now() },
        { id: generateId(), user_id: userId, subject_id: sub[2].id, title: 'Estudar 30h de Programação', type: 'subject', target: 30, current: 18, period: 'monthly', deadline: null, completed: false, created_at: now() },
      ];
      const demoSessions: StudySession[] = [];
      const sessionSubjects = [sub[0].id, sub[1].id, sub[2].id, sub[3].id];
      for (let i = 7; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0];
        sessionSubjects.forEach((sid, idx) => {
          if (Math.random() > 0.4) {
            demoSessions.push({
              id: generateId(),
              user_id: userId,
              subject_id: sid,
              duration: 30 + Math.floor(Math.random() * 90) * (idx % 2 === 0 ? 1 : 0.5),
              date: d,
              focus: idx % 2 === 0 ? 'Revisão de exercícios' : 'Leitura de conteúdo',
              created_at: now(),
            });
          }
        });
      }

      setSubjects(demoSubjects);
      setTasks(demoTasks);
      setExams(demoExams);
      setGoals(demoGoals);
      setStudySessions(demoSessions);

      saveLocalData({
        [userId]: {
          subjects: demoSubjects,
          tasks: demoTasks,
          exams: demoExams,
          goals: demoGoals,
          studySessions: demoSessions,
        }
      });
    }
  }, []);

  // Persist local data whenever state changes
  const persistLocal = useCallback((userId: string, data: {
    subjects?: Subject[];
    tasks?: Task[];
    exams?: Exam[];
    goals?: Goal[];
    studySessions?: StudySession[];
  }) => {
    const existing = loadLocalData() || {};
    existing[userId] = {
      subjects: data.subjects ?? subjects,
      tasks: data.tasks ?? tasks,
      exams: data.exams ?? exams,
      goals: data.goals ?? goals,
      studySessions: data.studySessions ?? studySessions,
    };
    saveLocalData(existing);
  }, [subjects, tasks, exams, goals, studySessions]);

  // Auth init
  useEffect(() => {
    const configured = isSupabaseConfigured();
    setUseSupabase(configured);

    if (configured) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          setUser({ id: session.user.id, email: session.user.email || '', name: session.user.user_metadata?.name || session.user.email || '' });
        }
        setAuthLoading(false);
      });
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          setUser({ id: session.user.id, email: session.user.email || '', name: session.user.user_metadata?.name || session.user.email || '' });
        } else {
          setUser(null);
        }
      });
      return () => subscription.unsubscribe();
    } else {
      // Demo mode - check local storage for saved user session
      const savedUser = localStorage.getItem('dsstudy_user');
      if (savedUser) {
        try {
          const u = JSON.parse(savedUser) as User;
          setUser(u);
          loadLocalUserData(u.id);
        } catch { /* empty */ }
      }
      setAuthLoading(false);
    }
  }, [loadLocalUserData]);

  // Load data when user changes (Supabase mode)
  useEffect(() => {
    if (user && useSupabase) {
      loadSupabaseData();
    } else if (user && !useSupabase) {
      loadLocalUserData(user.id);
    }
  }, [user?.id, useSupabase]);

  async function loadSupabaseData() {
    if (!user) return;
    setLoading(true);
    try {
      const [s, t, e, g, ss] = await Promise.all([
        supabase.from('subjects').select().eq('user_id', user.id),
        supabase.from('tasks').select().eq('user_id', user.id),
        supabase.from('exams').select().eq('user_id', user.id),
        supabase.from('goals').select().eq('user_id', user.id),
        supabase.from('study_sessions').select().eq('user_id', user.id),
      ]);
      if (s.error) console.error('Supabase subjects load error:', s.error);
      if (t.error) console.error('Supabase tasks load error:', t.error);
      if (e.error) console.error('Supabase exams load error:', e.error);
      if (g.error) console.error('Supabase goals load error:', g.error);
      if (ss.error) console.error('Supabase study_sessions load error:', ss.error);
      if (s.data) setSubjects(s.data as Subject[]);
      if (t.data) setTasks(t.data as Task[]);
      if (e.data) setExams(e.data as Exam[]);
      if (g.data) setGoals(g.data as Goal[]);
      if (ss.data) setStudySessions(ss.data as StudySession[]);
    } finally {
      setLoading(false);
    }
  }

  // AUTH
  const login = async (email: string, password: string): Promise<{ error: string | null }> => {
    if (useSupabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return { error: error?.message || null };
    } else {
      // Local auth
      const localUsers = JSON.parse(localStorage.getItem('dsstudy_users') || '[]') as User[];
      let found = localUsers.find(u => u.email === email);
      const pwd = localStorage.getItem(`dsstudy_pwd_${email}`);

      if (!found && email === DEMO_EMAIL && password === DEMO_PASSWORD) {
        found = ensureLocalUser(email, password, DEMO_NAME);
      }

      if (!found || pwd !== password) {
        return { error: 'Email ou senha incorretos.' };
      }
      setUser(found);
      localStorage.setItem('dsstudy_user', JSON.stringify(found));
      loadLocalUserData(found.id);
      return { error: null };
    }
  };

  const register = async (email: string, password: string, name: string): Promise<{ error: string | null }> => {
    if (useSupabase) {
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
      return { error: error?.message || null };
    } else {
      const localUsers = JSON.parse(localStorage.getItem('dsstudy_users') || '[]') as User[];
      if (localUsers.find(u => u.email === email)) {
        return { error: 'Este email já está cadastrado.' };
      }
      const newUser: User = { id: generateId(), email, name };
      localUsers.push(newUser);
      localStorage.setItem('dsstudy_users', JSON.stringify(localUsers));
      localStorage.setItem(`dsstudy_pwd_${email}`, password);
      setUser(newUser);
      localStorage.setItem('dsstudy_user', JSON.stringify(newUser));
      loadLocalUserData(newUser.id);
      return { error: null };
    }
  };

  const logout = async () => {
    if (useSupabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSubjects([]);
    setTasks([]);
    setExams([]);
    setGoals([]);
    setStudySessions([]);
    localStorage.removeItem('dsstudy_user');
    setCurrentPage('dashboard');
  };

  // SUBJECTS
  const addSubject = async (subject: Omit<Subject, 'id' | 'user_id' | 'created_at'>) => {
    if (!user) return;
    const subjectToInsert = { ...subject, user_id: user.id };
    if (useSupabase) {
      const { data, error } = await supabase.from('subjects').insert(subjectToInsert).select().single();
      if (error) throw error;
      if (data) setSubjects(prev => [...prev, data as Subject]);
    } else {
      const newSubject: Subject = { ...subjectToInsert, id: generateId(), created_at: now() };
      const updated = [...subjects, newSubject];
      setSubjects(updated);
      persistLocal(user.id, { subjects: updated });
    }
  };

  const updateSubject = async (id: string, subject: Partial<Subject>) => {
    if (!user) return;
    if (useSupabase) {
      await supabase.from('subjects').update(subject).eq('id', id);
    }
    const updated = subjects.map(s => s.id === id ? { ...s, ...subject } : s);
    setSubjects(updated);
    if (!useSupabase) persistLocal(user.id, { subjects: updated });
  };

  const deleteSubject = async (id: string) => {
    if (!user) return;
    if (useSupabase) {
      await supabase.from('subjects').delete().eq('id', id);
    }
    const updated = subjects.filter(s => s.id !== id);
    setSubjects(updated);
    const updatedTasks = tasks.map(t => t.subject_id === id ? { ...t, subject_id: null } : t);
    setTasks(updatedTasks);
    if (!useSupabase) persistLocal(user.id, { subjects: updated, tasks: updatedTasks });
  };

  // TASKS
  const addTask = async (task: Omit<Task, 'id' | 'user_id' | 'created_at'>) => {
    if (!user) return;
    const taskToInsert = { ...task, user_id: user.id };
    if (useSupabase) {
      const { data, error } = await supabase.from('tasks').insert(taskToInsert).select().single();
      if (error) throw error;
      if (data) setTasks(prev => [...prev, data as Task]);
    } else {
      const newTask: Task = { ...taskToInsert, id: generateId(), created_at: now() };
      const updated = [...tasks, newTask];
      setTasks(updated);
      persistLocal(user.id, { tasks: updated });
    }
  };

  const updateTask = async (id: string, task: Partial<Task>) => {
    if (!user) return;
    if (useSupabase) {
      await supabase.from('tasks').update(task).eq('id', id);
    }
    const updated = tasks.map(t => t.id === id ? { ...t, ...task } : t);
    setTasks(updated);
    if (!useSupabase) persistLocal(user.id, { tasks: updated });
  };

  const deleteTask = async (id: string) => {
    if (!user) return;
    if (useSupabase) {
      await supabase.from('tasks').delete().eq('id', id);
    }
    const updated = tasks.filter(t => t.id !== id);
    setTasks(updated);
    if (!useSupabase) persistLocal(user.id, { tasks: updated });
  };

  const toggleTaskComplete = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const newStatus: 'pending' | 'in_progress' | 'completed' = task.status === 'pending'
      ? 'in_progress'
      : task.status === 'in_progress'
        ? 'completed'
        : 'pending';
    await updateTask(id, { status: newStatus });
  };

  // EXAMS
  const addExam = async (exam: Omit<Exam, 'id' | 'user_id' | 'created_at'>) => {
    if (!user) return;
    const examToInsert = { ...exam, user_id: user.id };
    if (useSupabase) {
      const { data, error } = await supabase.from('exams').insert(examToInsert).select().single();
      if (error) throw error;
      if (data) setExams(prev => [...prev, data as Exam]);
    } else {
      const newExam: Exam = { ...examToInsert, id: generateId(), created_at: now() };
      const updated = [...exams, newExam];
      setExams(updated);
      persistLocal(user.id, { exams: updated });
    }
  };

  const updateExam = async (id: string, exam: Partial<Exam>) => {
    if (!user) return;
    if (useSupabase) {
      await supabase.from('exams').update(exam).eq('id', id);
    }
    const updated = exams.map(e => e.id === id ? { ...e, ...exam } : e);
    setExams(updated);
    if (!useSupabase) persistLocal(user.id, { exams: updated });
  };

  const deleteExam = async (id: string) => {
    if (!user) return;
    if (useSupabase) {
      await supabase.from('exams').delete().eq('id', id);
    }
    const updated = exams.filter(e => e.id !== id);
    setExams(updated);
    if (!useSupabase) persistLocal(user.id, { exams: updated });
  };

  // GOALS
  const addGoal = async (goal: Omit<Goal, 'id' | 'user_id' | 'created_at'>) => {
    if (!user) return;
    const goalToInsert = { ...goal, user_id: user.id };
    if (useSupabase) {
      const { data, error } = await supabase.from('goals').insert(goalToInsert).select().single();
      if (error) throw error;
      if (data) setGoals(prev => [...prev, data as Goal]);
    } else {
      const newGoal: Goal = { ...goalToInsert, id: generateId(), created_at: now() };
      const updated = [...goals, newGoal];
      setGoals(updated);
      persistLocal(user.id, { goals: updated });
    }
  };

  const updateGoal = async (id: string, goal: Partial<Goal>) => {
    if (!user) return;
    if (useSupabase) {
      await supabase.from('goals').update(goal).eq('id', id);
    }
    const updated = goals.map(g => g.id === id ? { ...g, ...goal } : g);
    setGoals(updated);
    if (!useSupabase) persistLocal(user.id, { goals: updated });
  };

  const deleteGoal = async (id: string) => {
    if (!user) return;
    if (useSupabase) {
      await supabase.from('goals').delete().eq('id', id);
    }
    const updated = goals.filter(g => g.id !== id);
    setGoals(updated);
    if (!useSupabase) persistLocal(user.id, { goals: updated });
  };

  // STUDY SESSIONS
  const addStudySession = async (session: Omit<StudySession, 'id' | 'user_id' | 'created_at'>) => {
    if (!user) return;
    const sessionToInsert = { ...session, user_id: user.id };
    // Remove nullable keys that the remote schema might not have to avoid 400 errors
    const insertPayload: Record<string, any> = { ...sessionToInsert };
    if (insertPayload.focus === null || insertPayload.focus === undefined) {
      delete insertPayload.focus;
    }
    if (useSupabase) {
      const { data, error } = await supabase.from('study_sessions').insert(insertPayload).select().single();
      if (error) {
        console.error('Supabase study_sessions insert error:', error);
        throw new Error(error.message || JSON.stringify(error));
      }
      if (data) setStudySessions(prev => [...prev, data as StudySession]);
    } else {
      const newSession: StudySession = { ...sessionToInsert, id: generateId(), created_at: now() };
      const updated = [...studySessions, newSession];
      setStudySessions(updated);
      persistLocal(user.id, { studySessions: updated });
    }
  };

  return (
    <AppContext.Provider value={{
      user, subjects, tasks, exams, goals, studySessions, loading, authLoading,
      currentPage, sidebarOpen, setCurrentPage, setSidebarOpen,
      login, register, logout,
      addSubject, updateSubject, deleteSubject,
      addTask, updateTask, deleteTask, toggleTaskComplete,
      addExam, updateExam, deleteExam,
      addGoal, updateGoal, deleteGoal,
      addStudySession,
      theme, setTheme,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
