import { useState, useRef, useEffect } from 'react';
import type { Task } from '../types';

interface TaskItemProps {
  task: Task;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateNote: (id: string, note: string) => void;
}

export default function TaskItem({ task, onComplete, onDelete, onUpdateNote }: TaskItemProps) {
  const gcalTag = task.note.match(/\[gcal:[^\]]+\]/)?.[0] ?? '';
  const displayNote = task.note.replace(/\s*\[gcal:[^\]]+\]/g, '').trim();

  const [editingNote, setEditingNote] = useState(false);
  const [noteValue, setNoteValue] = useState(displayNote);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const clean = task.note.replace(/\s*\[gcal:[^\]]+\]/g, '').trim();
    setNoteValue(clean);
  }, [task.note]);

  useEffect(() => {
    if (editingNote) textareaRef.current?.focus();
  }, [editingNote]);

  function commitNote() {
    setEditingNote(false);
    const trimmed = noteValue.trim();
    const fullNote = gcalTag ? (trimmed ? `${trimmed} ${gcalTag}` : gcalTag) : trimmed;
    if (fullNote !== task.note) {
      onUpdateNote(task.id, fullNote);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      commitNote();
    }
    if (e.key === 'Escape') {
      setNoteValue(task.note);
      setEditingNote(false);
    }
  }

  const classes = [
    'task-item',
    task.completed ? 'completed' : '',
    task.type === 'meeting' ? 'meeting' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={classes}>
      <div className="task-header">
        <input
          className="task-checkbox"
          type="checkbox"
          checked={task.completed}
          onChange={() => onComplete(task.id)}
        />
        <span className="task-icon">{task.type === 'meeting' ? '📅' : '·'}</span>
        {(task.timeStart || task.timeEnd) && (
          <span className="task-time-inline">
            {task.timeStart ?? '--:--'}〜{task.timeEnd ?? '--:--'}
          </span>
        )}
        <span className="task-title">{task.title}</span>
        <button className="task-delete" onClick={() => onDelete(task.id)} title="削除">✕</button>
      </div>

      {editingNote ? (
        <textarea
          ref={textareaRef}
          className="note-edit-input"
          value={noteValue}
          onChange={(e) => setNoteValue(e.target.value)}
          onBlur={commitNote}
          onKeyDown={handleKeyDown}
          placeholder="メモ..."
        />
      ) : (
        <div
          className={`task-note${!displayNote ? ' empty' : ''}`}
          onClick={() => setEditingNote(true)}
          title="クリックしてメモ編集"
        >
          {displayNote || 'メモを追加...'}
        </div>
      )}
    </div>
  );
}
