import { useEffect, useRef, useState } from 'react';
import { initialProgress, isSavedProgress } from './progress';
import type { Progress } from './progress';

export type ProgressStatus = 'loading' | 'ready' | 'saving' | 'load-error' | 'save-error' | 'conflict';

export function useProgress(enabled: boolean, onUnauthorized?: () => void, lang?: 'en' | 'es') {
  const [progress, setProgress] = useState(initialProgress);
  const [status, setStatus] = useState<ProgressStatus>('loading');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const revision = useRef(0);
  const lastSaved = useRef<Progress | null>(null);
  const generation = useRef(0);
  const saveControllerRef = useRef<AbortController | null>(null);
  const onUnauthorizedRef = useRef(onUnauthorized);
  onUnauthorizedRef.current = onUnauthorized;
  const langRef = useRef(lang);
  langRef.current = lang;

  useEffect(() => {
    return () => {
      generation.current += 1;
      saveControllerRef.current?.abort();
      saveControllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    generation.current += 1;
    const requestGeneration = generation.current;
    saveControllerRef.current?.abort();
    saveControllerRef.current = null;

    if (!enabled) {
      revision.current = 0;
      lastSaved.current = null;
      setProgress(initialProgress());
      setStatus('loading');
      return;
    }

    const controller = new AbortController();
    setStatus('loading');

    async function load() {
      try {
        const response = await fetch('/api/progress', {
          credentials: 'same-origin',
          signal: controller.signal
        });
        if (controller.signal.aborted || generation.current !== requestGeneration) return;
        if (response.status === 401) {
          revision.current = 0;
          lastSaved.current = null;
          setProgress(initialProgress());
          setStatus('loading');
          onUnauthorizedRef.current?.();
          return;
        }
        if (!response.ok) throw new Error('Could not load progress');
        const saved: unknown = await response.json();
        if (!isSavedProgress(saved)) throw new Error('Invalid saved progress');
        if (controller.signal.aborted || generation.current !== requestGeneration) return;
        revision.current = saved.revision;
        lastSaved.current = saved.progress;
        setProgress(saved.progress);
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted && generation.current === requestGeneration) {
          setStatus('load-error');
        }
      }
    }

    void load();
    return () => {
      controller.abort();
    };
  }, [enabled, loadAttempt]);

  useEffect(() => {
    if (!enabled || status !== 'ready' || lastSaved.current === null || progress === lastSaved.current) {
      return;
    }

    const snapshot = progress;
    const requestGeneration = generation.current;
    saveControllerRef.current?.abort();
    const controller = new AbortController();
    saveControllerRef.current = controller;
    setStatus('saving');

    async function save() {
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (langRef.current) {
          headers['X-App-Lang'] = langRef.current;
        }
        const response = await fetch('/api/progress', {
          method: 'PUT',
          credentials: 'same-origin',
          headers,
          body: JSON.stringify({ revision: revision.current, progress: snapshot }),
          signal: controller.signal
        });
        if (controller.signal.aborted || generation.current !== requestGeneration) return;
        if (response.status === 401) {
          revision.current = 0;
          lastSaved.current = null;
          setProgress(initialProgress());
          setStatus('loading');
          onUnauthorizedRef.current?.();
          return;
        }
        if (response.status === 409) {
          setStatus('conflict');
          return;
        }
        if (!response.ok) throw new Error('Could not save progress');
        const saved: unknown = await response.json();
        if (
          typeof saved !== 'object' ||
          saved === null ||
          !('revision' in saved) ||
          typeof (saved as { revision: unknown }).revision !== 'number' ||
          !Number.isInteger((saved as { revision: unknown }).revision)
        ) {
          throw new Error('Invalid save response');
        }
        if (controller.signal.aborted || generation.current !== requestGeneration) return;
        revision.current = (saved as { revision: number }).revision;
        lastSaved.current = snapshot;
        setStatus('ready');
      } catch {
        if (!controller.signal.aborted && generation.current === requestGeneration) {
          setStatus('save-error');
        }
      } finally {
        if (saveControllerRef.current === controller) {
          saveControllerRef.current = null;
        }
      }
    }

    void save();
  }, [enabled, progress, status]);

  useEffect(() => {
    if (!enabled || status === 'loading' || status === 'load-error' || lastSaved.current === null || progress === lastSaved.current) {
      return;
    }
    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }
    window.addEventListener('beforeunload', warnBeforeLeaving);
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving);
  }, [enabled, progress, status]);

  function updateProgress(update: (previous: Progress) => Progress) {
    if (!enabled || status === 'loading' || status === 'load-error' || status === 'conflict') return;
    setProgress(update);
  }

  function retry() {
    if (!enabled) return;
    if (status === 'save-error') {
      setStatus('ready');
    } else {
      setStatus('loading');
      setLoadAttempt(attempt => attempt + 1);
    }
  }

  return { progress, status, updateProgress, retry };
}
