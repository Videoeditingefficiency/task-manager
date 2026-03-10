export interface CalendarEvent {
  id: string;
  summary?: string;
  description?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
}

const CLIENT_ID_KEY = 'gcal-client-id';
const TOKEN_KEY = 'gcal-token';

interface StoredToken {
  token: string;
  expiresAt: number;
}

export function getStoredToken(): string | null {
  try {
    const raw = localStorage.getItem(TOKEN_KEY);
    if (!raw) return null;
    const { token, expiresAt } = JSON.parse(raw) as StoredToken;
    if (Date.now() >= expiresAt) { localStorage.removeItem(TOKEN_KEY); return null; }
    return token;
  } catch { return null; }
}

function storeToken(token: string, expiresIn: number): void {
  const expiresAt = Date.now() + Math.max(expiresIn - 60, 60) * 1000;
  localStorage.setItem(TOKEN_KEY, JSON.stringify({ token, expiresAt }));
}

export function clearStoredToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export function getSavedClientId(): string {
  return localStorage.getItem(CLIENT_ID_KEY) ?? '';
}

export function saveClientId(id: string): void {
  localStorage.setItem(CLIENT_ID_KEY, id.trim());
}

export function clearClientId(): void {
  localStorage.removeItem(CLIENT_ID_KEY);
}

function loadGsi(): Promise<void> {
  return new Promise((resolve, reject) => {
    if ((window as any).google?.accounts?.oauth2) { resolve(); return; }
    if (document.getElementById('gsi-script')) {
      // Already loading, wait
      const check = setInterval(() => {
        if ((window as any).google?.accounts?.oauth2) { clearInterval(check); resolve(); }
      }, 100);
      return;
    }
    const s = document.createElement('script');
    s.id = 'gsi-script';
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Google Identity Services の読み込みに失敗しました'));
    document.head.appendChild(s);
  });
}

export async function requestAccessToken(clientId: string): Promise<string> {
  await loadGsi();
  return new Promise((resolve, reject) => {
    const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: 'https://www.googleapis.com/auth/calendar.readonly',
      callback: (resp: any) => {
        if (resp.error) reject(new Error(resp.error_description ?? resp.error));
        else {
          const token = resp.access_token as string;
          storeToken(token, resp.expires_in ? Number(resp.expires_in) : 3600);
          resolve(token);
        }
      },
    });
    tokenClient.requestAccessToken({ prompt: '' });
  });
}

function getLocalTimeBounds(dateStr: string): { timeMin: string; timeMax: string } {
  const offset = new Date().getTimezoneOffset(); // minutes, negative for JST
  const sign = offset <= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  const tz = `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
  return {
    timeMin: `${dateStr}T00:00:00${tz}`,
    timeMax: `${dateStr}T23:59:59${tz}`,
  };
}

export async function fetchEvents(accessToken: string, dateStr: string): Promise<CalendarEvent[]> {
  const { timeMin, timeMax } = getLocalTimeBounds(dateStr);
  const params = new URLSearchParams({
    timeMin,
    timeMax,
    singleEvents: 'true',
    orderBy: 'startTime',
  });
  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (res.status === 401) throw new Error('TOKEN_EXPIRED');
  if (!res.ok) throw new Error(`Calendar API エラー: ${res.status}`);
  const data = await res.json();
  return (data.items ?? []) as CalendarEvent[];
}

export function formatEventTime(event: CalendarEvent): string {
  if (event.start.dateTime) {
    const s = new Date(event.start.dateTime);
    const e = new Date(event.end.dateTime!);
    const fmt = (d: Date) => `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
    return `${fmt(s)}〜${fmt(e)}`;
  }
  return '終日';
}

export function extractEventTime(event: CalendarEvent): { timeStart?: string; timeEnd?: string } {
  if (event.start.dateTime) {
    const s = new Date(event.start.dateTime);
    const e = new Date(event.end.dateTime!);
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      timeStart: `${pad(s.getHours())}:${pad(s.getMinutes())}`,
      timeEnd: `${pad(e.getHours())}:${pad(e.getMinutes())}`,
    };
  }
  return {};
}
