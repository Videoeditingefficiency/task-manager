import type { Task } from '../types';
import TaskItem from './TaskItem';

interface TaskListProps {
  tasks: Task[];
  title: string;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateNote: (id: string, note: string) => void;
}

export default function TaskList({ tasks, title, onComplete, onDelete, onUpdateNote }: TaskListProps) {
  return (
    <div className="task-section">
      <div className="section-title">{title}</div>
      <div className="task-list">
        {tasks.length === 0 ? (
          <div className="task-empty">タスクはありません</div>
        ) : (
          tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onComplete={onComplete}
              onDelete={onDelete}
              onUpdateNote={onUpdateNote}
            />
          ))
        )}
      </div>
    </div>
  );
}
