import { useState, useRef } from 'react';
import type { TaskType } from '../types';

interface AddTaskFormProps {
  onAdd: (title: string, note: string, type: TaskType, date: string, timeStart?: string, timeEnd?: string) => void;
}

function getDateString(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function AddTaskForm({ onAdd }: AddTaskFormProps) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [type, setType] = useState<TaskType>('normal');
  const [dateOffset, setDateOffset] = useState<'0' | '1'>('0');
  const [showNote, setShowNote] = useState(false);
  const [showTime, setShowTime] = useState(false);
  const [timeStart, setTimeStart] = useState('');
  const [timeEnd, setTimeEnd] = useState('');
  const composingRef = useRef(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    onAdd(
      trimmed,
      note,
      type,
      getDateString(Number(dateOffset)),
      showTime && timeStart ? timeStart : undefined,
      showTime && timeEnd ? timeEnd : undefined,
    );
    setTitle('');
    setNote('');
    setType('normal');
    setDateOffset('0');
    setShowNote(false);
    setShowTime(false);
    setTimeStart('');
    setTimeEnd('');
  }

  return (
    <form className="add-form" onSubmit={handleSubmit}>
      <div className="add-form-row">
        <input
          className="title-input"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onCompositionStart={() => { composingRef.current = true; }}
          onCompositionEnd={() => { setTimeout(() => { composingRef.current = false; }, 0); }}
          onKeyDown={(e) => { if (e.key === 'Enter' && composingRef.current) e.preventDefault(); }}
          placeholder="タスクを追加..."
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        <button className="add-btn" type="submit" disabled={!title.trim()}>
          追加
        </button>
      </div>
      <div className="add-form-row">
        <div className="form-controls">
          <select value={type} onChange={(e) => setType(e.target.value as TaskType)}>
            <option value="normal">通常</option>
            <option value="meeting">📅 ミーティング</option>
          </select>
          <select value={dateOffset} onChange={(e) => setDateOffset(e.target.value as '0' | '1')}>
            <option value="0">今日</option>
            <option value="1">明日</option>
          </select>
          <button
            type="button"
            className="note-toggle"
            onClick={() => setShowNote((v) => !v)}
          >
            メモ{showNote ? '▲' : '▼'}
          </button>
          <button
            type="button"
            className={`note-toggle${showTime ? ' active' : ''}`}
            onClick={() => setShowTime((v) => !v)}
          >
            ⏰{showTime ? '▲' : '▼'}
          </button>
        </div>
      </div>
      {showNote && (
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="メモ（例: 18時以降対応）"
        />
      )}
      {showTime && (
        <div className="add-form-row time-row">
          <input
            type="time"
            value={timeStart}
            onChange={(e) => setTimeStart(e.target.value)}
          />
          <span className="time-sep">〜</span>
          <input
            type="time"
            value={timeEnd}
            onChange={(e) => setTimeEnd(e.target.value)}
          />
        </div>
      )}
    </form>
  );
}
