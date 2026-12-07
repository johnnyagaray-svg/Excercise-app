import { useCallback, useEffect, useState } from 'react';
import { scheduleEvents, type SchedulePlan } from './peptide-tools-logic';

const endpoint = '/api/peptide-schedules';
type State = { plans: SchedulePlan[]; whatsappAvailable: boolean; googleClientId: string | null };
const empty: State = { plans: [], whatsappAvailable: false, googleClientId: null };

async function request(method: string, body: unknown) {
  const response = await fetch(endpoint, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error('Schedule request failed');
}

export function usePeptideSchedules(userId: string) {
  const [state, setState] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    const key = 'muscle-house:peptide-tools:v1:' + encodeURIComponent(userId) + ':plans';
    setLoading(true);
    setError(false);
    setState(empty);
    async function load() {
      async function fetchState() {
        const response = await fetch(endpoint, { signal });
        if (!response.ok) throw new Error('Schedule load failed');
        return await response.json() as State;
      }
      let legacy: SchedulePlan[] = [];
      try {
        const value: unknown = JSON.parse(localStorage.getItem(key) || '[]');
        if (Array.isArray(value)) legacy = value.filter(p => p && typeof p.id === 'string' && typeof p.title === 'string'
          && p.title.trim() && Array.isArray(p.entries) && scheduleEvents(p).length);
      } catch { /* Browser storage can be unavailable. Account schedules still load. */ }
      const current = await fetchState();
      if (signal.aborted) return;
      if (legacy.length) {
        try {
          for (let i = 0; i < legacy.length; i += 100) {
            if (signal.aborted) return;
            await request('POST', { legacy: legacy.slice(i, i + 100) });
          }
          const imported = await fetchState();
          if (!signal.aborted) {
            setState(imported);
            try { localStorage.removeItem(key); } catch { /* Re-import is idempotent. */ }
          }
        } catch {
          if (!signal.aborted) { setState(current); setError(true); }
        }
      } else setState(current);
    }
    void load().catch(() => { if (!signal.aborted) setError(true); })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [userId, retry]);

  const save = useCallback(async (plan: SchedulePlan) => {
    await request('PUT', plan);
    setState(s => ({ ...s, plans: [...s.plans.filter(p => p.id !== plan.id), plan] }));
  }, []);
  const remove = useCallback(async (id: string) => {
    await request('DELETE', { id });
    setState(s => ({ ...s, plans: s.plans.filter(p => p.id !== id) }));
  }, []);
  return { ...state, loading, error, reload: () => setRetry(n => n + 1), save, remove };
}

type OAuthResponse = { access_token?: string; error?: string };
type TokenClient = { requestAccessToken: () => void };
type GoogleOAuth = {
  initTokenClient(options: {
    client_id: string; scope: string; prompt: string; callback: (data: OAuthResponse) => void;
    error_callback: () => void;
  }): TokenClient;
};
const scope = 'https://www.googleapis.com/auth/calendar.events.owned';
const google = () => (window as Window & { google?: { accounts?: { oauth2?: GoogleOAuth } } }).google?.accounts?.oauth2;
let loadingGoogle: Promise<void> | undefined;
export function preloadGoogleCalendar() {
  if (google()) return Promise.resolve();
  if (!loadingGoogle) {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    loadingGoogle = new Promise<void>((resolve, reject) => {
      script.onload = () => google() ? resolve() : reject(new Error('Google Calendar unavailable'));
      script.onerror = () => reject(new Error('Google Calendar unavailable'));
      document.head.append(script);
    }).catch(error => {
      script.remove();
      loadingGoogle = undefined;
      throw error;
    });
  }
  return loadingGoogle;
}

export async function updateGoogleCalendar(clientId: string, userId: string, plan: SchedulePlan, remove: boolean, summary: string) {
  const oauth = google();
  if (!oauth) throw new Error('Google Calendar is loading');
  const token = await new Promise<string>((resolve, reject) => {
    oauth.initTokenClient({
      client_id: clientId, scope, prompt: 'select_account',
      callback: result => result.access_token && !result.error ? resolve(result.access_token) : reject(new Error('Google access denied')),
      error_callback: () => reject(new Error('Google access cancelled'))
    }).requestAccessToken();
  });
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(userId + ':' + plan.id));
  const id = 'mh' + Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join('');
  const base = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
  if (remove) {
    const response = await fetch(base + '/' + id, { method: 'DELETE', headers });
    if (!response.ok && response.status !== 404 && response.status !== 410) throw new Error('Calendar removal failed');
    return;
  }
  const end = new Date(plan.start + 'T00:00:00Z');
  end.setUTCDate(end.getUTCDate() + 1);
  const count = scheduleEvents(plan).length;
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const event = {
    summary, status: 'confirmed', visibility: 'private',
    start: { date: plan.start, timeZone }, end: { date: end.toISOString().slice(0, 10), timeZone },
    recurrence: count > 1 ? ['RRULE:FREQ=' + (plan.frequency === 'daily' ? 'DAILY' : 'WEEKLY') + ';COUNT=' + count] : []
  };
  const existing = await fetch(base + '/' + id, { method: 'PATCH', headers, body: JSON.stringify(event) });
  if (existing.ok) return;
  if (existing.status !== 404 && existing.status !== 410) throw new Error('Calendar update failed');
  const inserted = await fetch(base, { method: 'POST', headers, body: JSON.stringify({ ...event, id }) });
  if (inserted.status === 409) {
    const update = await fetch(base + '/' + id, { method: 'PATCH', headers, body: JSON.stringify(event) });
    if (update.ok) return;
  }
  if (!inserted.ok) throw new Error('Calendar insertion failed');
}
