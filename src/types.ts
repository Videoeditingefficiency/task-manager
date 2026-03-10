export type TaskType = 'normal' | 'meeting';

export interface Task {
  id: string;
  title: string;
  note: string;
  type: TaskType;
  completed: boolean;
  date: string; // YYYY-MM-DD形式
  createdAt: string; // ISO文字列
  timeStart?: string; // HH:MM
  timeEnd?: string;   // HH:MM
}
