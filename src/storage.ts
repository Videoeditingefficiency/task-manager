import type { Task, TaskType } from './types';

const STORAGE_KEY = 'task-manager-tasks';

export function getTodayString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Task[];
  } catch {
    return [];
  }
}

export function saveTasks(tasks: Task[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error('saveTasks failed:', error);
  }
}

export function createTask(
  title: string,
  note: string,
  type: TaskType,
  date: string,
  timeStart?: string,
  timeEnd?: string,
): Task {
  return {
    id: crypto.randomUUID(),
    title,
    note,
    type,
    completed: false,
    date,
    createdAt: new Date().toISOString(),
    ...(timeStart !== undefined && { timeStart }),
    ...(timeEnd !== undefined && { timeEnd }),
  };
}

export function carryOverTasks(): void {
  try {
    const today = getTodayString();
    const tasks = getTasks();
    let updated = false;
    const carried = tasks.map((task) => {
      if (!task.completed && task.date < today) {
        updated = true;
        return { ...task, date: today };
      }
      return task;
    });
    if (updated) saveTasks(carried);
  } catch (error) {
    console.error('carryOverTasks failed:', error);
  }
}
