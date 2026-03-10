import { useState, useEffect, useCallback, useMemo } from 'react';
import './App.css';
import type { Task, TaskType } from './types';
import { getTasks, saveTasks, createTask, carryOverTasks, getTodayString } from './storage';
import type { CalendarEvent } from './googleCalendar';
import { getSavedClientId, getStoredToken, fetchEvents, extractEventTime } from './googleCalendar';
import AddTaskForm from './components/AddTaskForm';
import TaskList from './components/TaskList';
import GoogleCalendarSync from './components/GoogleCalendarSync';

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${y}/${m}/${d}`;
}

function getTomorrowString(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showCompleted, setShowCompleted] = useState(false);

  useEffect(() => {
    carryOverTasks();
    const loadedTasks = getTasks();
    setTasks(loadedTasks);

    // Google カレンダーのトークンが有効なら今日の予定を自動インポート
    const clientId = getSavedClientId();
    const token = getStoredToken();
    if (clientId && token) {
      const todayStr = getTodayString();
      fetchEvents(token, todayStr).then((events) => {
        const existingIds = new Set(
          loadedTasks
            .map((t) => t.note.match(/\[gcal:([^\]]+)\]/)?.[1])
            .filter((id): id is string => id != null)
        );
        const newTasks = events
          .filter((e) => !existingIds.has(e.id))
          .map((e) => {
            const { timeStart, timeEnd } = extractEventTime(e);
            return createTask(e.summary ?? '(タイトルなし)', `[gcal:${e.id}]`, 'meeting', todayStr, timeStart, timeEnd);
          });
        if (newTasks.length > 0) {
          const updated = [...loadedTasks, ...newTasks];
          setTasks(updated);
          saveTasks(updated);
        }
      }).catch(() => {}); // トークン切れ等は無視
    }
  }, []);

  const persist = useCallback((updated: Task[]) => {
    setTasks(updated);
    saveTasks(updated);
  }, []);

  function handleAdd(title: string, note: string, type: TaskType, date: string, timeStart?: string, timeEnd?: string) {
    const task = createTask(title, note, type, date, timeStart, timeEnd);
    persist([...tasks, task]);
  }

  function handleComplete(id: string) {
    persist(tasks.map((t) => t.id === id ? { ...t, completed: !t.completed } : t));
  }

  function handleDelete(id: string) {
    persist(tasks.filter((t) => t.id !== id));
  }

  function handleUpdateNote(id: string, note: string) {
    persist(tasks.map((t) => t.id === id ? { ...t, note } : t));
  }

  function handleCalendarImport(event: CalendarEvent, date: string) {
    if (importedEventIds.has(event.id)) return;
    const { timeStart, timeEnd } = extractEventTime(event);
    const task = createTask(event.summary ?? '(タイトルなし)', `[gcal:${event.id}]`, 'meeting', date, timeStart, timeEnd);
    persist([...tasks, task]);
  }

  const importedEventIds = useMemo(() => {
    const ids = new Set<string>();
    for (const t of tasks) {
      const m = t.note.match(/\[gcal:([^\]]+)\]/);
      if (m) ids.add(m[1]);
    }
    return ids;
  }, [tasks]);

  const today = getTodayString();
  const tomorrow = getTomorrowString();

  const todayTasks = tasks.filter((t) => !t.completed && t.date === today);
  const tomorrowTasks = tasks.filter((t) => !t.completed && t.date === tomorrow);
  const futureTasks = tasks.filter((t) => !t.completed && t.date > tomorrow);
  const completedTasks = tasks.filter((t) => t.completed);

  return (
    <div className="app">
      <header className="app-header">
        <span className="app-title">タスク</span>
        <span className="today-date">{formatDate(today)}</span>
      </header>

      <AddTaskForm onAdd={handleAdd} />

      <GoogleCalendarSync
        importedEventIds={importedEventIds}
        onImport={handleCalendarImport}
      />

      <TaskList
        title="今日"
        tasks={todayTasks}
        onComplete={handleComplete}
        onDelete={handleDelete}
        onUpdateNote={handleUpdateNote}
      />

      {tomorrowTasks.length > 0 && (
        <TaskList
          title="明日"
          tasks={tomorrowTasks}
          onComplete={handleComplete}
          onDelete={handleDelete}
          onUpdateNote={handleUpdateNote}
        />
      )}

      {futureTasks.length > 0 && (
        <TaskList
          title="それ以降"
          tasks={futureTasks}
          onComplete={handleComplete}
          onDelete={handleDelete}
          onUpdateNote={handleUpdateNote}
        />
      )}

      {completedTasks.length > 0 && (
        <div className="completed-section">
          <button
            className="completed-toggle"
            onClick={() => setShowCompleted((v) => !v)}
          >
            {showCompleted ? '▼' : '▶'} 完了済み ({completedTasks.length})
          </button>
          {showCompleted && (
            <TaskList
              title=""
              tasks={completedTasks}
              onComplete={handleComplete}
              onDelete={handleDelete}
              onUpdateNote={handleUpdateNote}
            />
          )}
        </div>
      )}
    </div>
  );
}
