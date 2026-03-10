import { useState, useEffect } from 'react';
import type { CalendarEvent } from '../googleCalendar';
import {
  getSavedClientId,
  saveClientId,
  clearClientId,
  getStoredToken,
  clearStoredToken,
  requestAccessToken,
  fetchEvents,
  formatEventTime,
} from '../googleCalendar';
import { getTodayString } from '../storage';

interface Props {
  importedEventIds: Set<string>;
  onImport: (event: CalendarEvent, date: string) => void;
}

function getTomorrowString(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

type Events = { today: CalendarEvent[]; tomorrow: CalendarEvent[] };

export default function GoogleCalendarSync({ importedEventIds, onImport }: Props) {
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState(getSavedClientId);
  const [showSetup, setShowSetup] = useState(() => !getSavedClientId() || !getStoredToken());
  const [accessToken, setAccessToken] = useState(() => getStoredToken() ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [events, setEvents] = useState<Events | null>(null);

  const today = getTodayString();
  const tomorrow = getTomorrowString();

  // 起動時に保存済みトークンがあれば自動同期（表示用）
  useEffect(() => {
    const token = getStoredToken();
    if (token && getSavedClientId()) {
      doSync(token);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleConnect() {
    const id = clientId.trim();
    if (!id) return;
    saveClientId(id);
    setLoading(true);
    setError('');
    try {
      const token = await requestAccessToken(id);
      setAccessToken(token);
      setShowSetup(false);
      await doSync(token);
    } catch (e: any) {
      setError(e.message ?? '接続に失敗しました');
    } finally {
      setLoading(false);
    }
  }

  async function doSync(token: string) {
    setLoading(true);
    setError('');
    try {
      const [todayEvts, tomorrowEvts] = await Promise.all([
        fetchEvents(token, today),
        fetchEvents(token, tomorrow),
      ]);
      setEvents({ today: todayEvts, tomorrow: tomorrowEvts });
    } catch (e: any) {
      if (e.message === 'TOKEN_EXPIRED') {
        setAccessToken('');
        clearStoredToken();
        setShowSetup(true);
        setError('認証が期限切れです。再度「接続」してください');
      } else {
        setError(e.message ?? '同期に失敗しました');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleDisconnect() {
    clearClientId();
    clearStoredToken();
    setClientId('');
    setAccessToken('');
    setEvents(null);
    setShowSetup(true);
    setError('');
  }

  const isConnected = !showSetup;

  return (
    <div className="gcal-section">
      <button className="gcal-toggle" onClick={() => setOpen((v) => !v)}>
        <span>
          📅 Google カレンダー連携
          {isConnected && <span className="gcal-connected-badge">接続中</span>}
        </span>
        <span className="gcal-toggle-arrow">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div className="gcal-body">
          {showSetup ? (
            <div className="gcal-setup">
              <p className="gcal-hint">
                Google Cloud Console で作成した OAuth 2.0 Client ID を入力してください。
                <br />承認済みの JavaScript 生成元に <code>http://localhost:5173</code> を追加する必要があります。
              </p>
              <div className="gcal-id-row">
                <input
                  type="text"
                  className="gcal-input"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  placeholder="xxxx.apps.googleusercontent.com"
                  onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
                />
                <button
                  className="gcal-btn"
                  onClick={handleConnect}
                  disabled={!clientId.trim() || loading}
                >
                  {loading ? '...' : '接続'}
                </button>
              </div>
            </div>
          ) : (
            <div className="gcal-controls">
              <button
                className="gcal-btn"
                onClick={() => (accessToken ? doSync(accessToken) : handleConnect())}
                disabled={loading}
              >
                {loading ? '同期中...' : '↻ 同期'}
              </button>
              {!accessToken && (
                <button className="gcal-btn" onClick={handleConnect} disabled={loading}>
                  再接続
                </button>
              )}
              <button className="gcal-btn-secondary" onClick={handleDisconnect}>
                連携解除
              </button>
            </div>
          )}

          {error && <p className="gcal-error">{error}</p>}

          {events && (
            <div className="gcal-events">
              {(['today', 'tomorrow'] as const).map((key) => {
                const evts = events[key];
                const dateStr = key === 'today' ? today : tomorrow;
                const label = key === 'today' ? '今日' : '明日';
                return (
                  <div key={key} className="gcal-day">
                    <div className="gcal-day-label">{label}</div>
                    {evts.length === 0 ? (
                      <p className="gcal-no-events">予定なし</p>
                    ) : (
                      evts.map((evt) => {
                        const imported = importedEventIds.has(evt.id);
                        return (
                          <div key={evt.id} className="gcal-event">
                            <div className="gcal-event-info">
                              <span className="gcal-event-time">{formatEventTime(evt)}</span>
                              <span className="gcal-event-title">
                                {evt.summary ?? '(タイトルなし)'}
                              </span>
                            </div>
                            <button
                              className={`gcal-import-btn${imported ? ' imported' : ''}`}
                              onClick={() => !imported && onImport(evt, dateStr)}
                              disabled={imported}
                            >
                              {imported ? '✓' : '追加'}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
