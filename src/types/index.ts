export type Priority = 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type ExamStatus = 'scheduled' | 'completed';
export type GoalType = 'time' | 'tasks' | 'subject' | 'exam';
export type GoalPeriod = 'weekly' | 'monthly' | 'semester';

export interface Subject {
  id: string;
  user_id: string;
  name: string;
  color: string;
  description: string | null;
  created_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string;
  description: string | null;
  priority: Priority;
  status: TaskStatus;
  due_date: string | null;
  estimated_time: number | null;
  pinned: boolean;
  created_at: string;
}

export interface Exam {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string;
  exam_date: string;
  location: string | null;
  content: string | null;
  importance: Priority;
  status: ExamStatus;
  created_at: string;
}

export interface Goal {
  id: string;
  user_id: string;
  subject_id: string | null;
  title: string;
  type: GoalType;
  target: number;
  current: number;
  period: GoalPeriod;
  deadline: string | null;
  completed: boolean;
  created_at: string;
}

export interface StudySession {
  id: string;
  user_id: string;
  subject_id: string | null;
  duration: number;
  date: string;
  focus: string | null;
  created_at: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
}
