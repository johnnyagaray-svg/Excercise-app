import { useEffect, useState, type FormEvent } from 'react';
import {
  MAX_PEPTIDE_PROTOCOL_LENGTH,
  PEPTIDE_PROTOCOL_LABELS,
  PEPTIDE_PROTOCOL_SECTIONS,
  type PeptideProtocol
} from './catalog';
import type { Lang } from './i18n';
import { PeptideProtocolDetails } from './PeptideProtocolDetails';
import { REVIEWED_RESEARCH } from './peptide-research';
import { PEPTIDE_LIBRARY } from './peptides-data';

export function PeptideProtocolEditor({ lang, onSessionExpired }: {
  lang: Lang;
  onSessionExpired: () => void;
}) {
  const es = lang === 'es';
  const [id, setId] = useState(PEPTIDE_LIBRARY[0].id);
  const [protocol, setProtocol] = useState<PeptideProtocol | null>(null);
  const [saved, setSaved] = useState<PeptideProtocol | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);
  const [status, setStatus] = useState<'saved' | 'loadError' | 'saveError' | 'conflict' | null>(null);
  const [previewLang, setPreviewLang] = useState<Lang | null>(null);
  const selectedEntry = PEPTIDE_LIBRARY.find(entry => entry.id === id);
  const dirty = !!protocol && !!saved && (
    protocol.es !== saved.es || protocol.en !== saved.en ||
    PEPTIDE_PROTOCOL_SECTIONS.some(key =>
      protocol.sections[key].es !== saved.sections[key].es ||
      protocol.sections[key].en !== saved.sections[key].en
    )
  );
  const sectionKeys = saved?.es || saved?.en
    ? [...PEPTIDE_PROTOCOL_SECTIONS, 'legacy' as const]
    : PEPTIDE_PROTOCOL_SECTIONS;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setStatus(null);
    setProtocol(null);
    setSaved(null);
    fetch(`/api/peptide-protocols/${id}`, { signal: controller.signal })
      .then(async response => {
        if (response.status === 401) onSessionExpired();
        if (!response.ok) throw new Error('Failed to load protocol');
        const current = await response.json() as PeptideProtocol;
        if (controller.signal.aborted) return;
        setProtocol(current);
        setSaved(current);
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('loadError');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, reload, onSessionExpired]);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!protocol || !dirty || saving) return;
    setSaving(true);
    setStatus(null);
    try {
      const response = await fetch(`/api/admin/peptide-protocols/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(protocol)
      });
      if (response.status === 401) onSessionExpired();
      if (response.status === 409) {
        setStatus('conflict');
        return;
      }
      if (!response.ok) throw new Error('Failed to publish protocol');
      const updated = await response.json() as PeptideProtocol;
      setProtocol(updated);
      setSaved(updated);
      setStatus('saved');
    } catch {
      setStatus('saveError');
    } finally {
      setSaving(false);
    }
  }

  const message = {
    saved: es ? 'Cambios publicados en la ficha.' : 'Changes published on the entry.',
    loadError: es ? 'No se pudo cargar el protocolo.' : 'The protocol could not be loaded.',
    saveError: es ? 'No se pudieron publicar los cambios.' : 'The changes could not be published.',
    conflict: es ? 'Otro administrador guardó cambios. Copia tu texto y recarga la ficha antes de publicarlo.' : 'Another administrator saved changes. Copy your text and reload the entry before publishing.'
  };

  function confirmDiscard() {
    return !dirty || window.confirm(es ? '¿Descartar los cambios sin publicar?' : 'Discard unpublished changes?');
  }

  return (
    <section className="space-y-5 rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6">
      <div className="space-y-2">
        <h2 className="text-lg font-bold text-white">{es ? 'Protocolos de péptidos' : 'Peptide protocols'}</h2>
        <p className="text-sm text-slate-400">
          {es
            ? 'Al publicar, los usuarios de Muscle House podrán leer cada apartado en la ficha. Borra el texto de un apartado y vuelve a publicar para retirarlo.'
            : 'Publishing makes each section visible on the entry to Muscle House users. Clear the text in a section and publish again to remove it.'}
        </p>
      </div>
      <label className="block space-y-2 text-sm font-semibold text-slate-200">
        <span>{es ? 'Ficha' : 'Entry'}</span>
        <select
          value={id}
          disabled={saving}
          onChange={event => {
            if (confirmDiscard()) setId(Number(event.target.value));
          }}
          className="block w-full max-w-xl rounded-xl border border-slate-700 bg-slate-950 p-3 text-white"
        >
          {PEPTIDE_LIBRARY.map(entry => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
        </select>
      </label>
      {loading && <p role="status" className="text-sm text-slate-400">{es ? 'Cargando…' : 'Loading…'}</p>}
      {protocol && (
        <form onSubmit={publish} className="space-y-4">
          {sectionKeys.map(key => (
            <fieldset key={key} className="rounded-2xl border border-slate-800 p-4">
              <legend className="px-2 text-sm font-bold text-slate-100">
                {key === 'legacy'
                  ? (es ? 'Protocolo anterior' : 'Previous protocol')
                  : PEPTIDE_PROTOCOL_LABELS[key][lang]}
              </legend>
              <div className="grid gap-4 lg:grid-cols-2">
                {(['es', 'en'] as const).map(language => (
                  <label key={language} className="block space-y-2 text-sm font-semibold text-slate-200">
                    <span>{language === 'es' ? 'Español' : 'English'}</span>
                    <textarea
                      lang={language}
                      rows={4}
                      maxLength={MAX_PEPTIDE_PROTOCOL_LENGTH}
                      disabled={saving}
                      value={key === 'legacy' ? protocol[language] : protocol.sections[key][language]}
                      onChange={event => {
                        const value = event.target.value;
                        setProtocol(current => {
                          if (!current) return current;
                          if (key === 'legacy') return { ...current, [language]: value };
                          return {
                            ...current,
                            sections: {
                              ...current.sections,
                              [key]: { ...current.sections[key], [language]: value }
                            }
                          };
                        });
                        if (status === 'saved') setStatus(null);
                      }}
                      className="block w-full resize-y rounded-xl border border-slate-700 bg-slate-950 p-3 font-normal text-white"
                    />
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <details className="space-y-3 rounded-2xl border border-slate-800 p-4">
            <summary className="cursor-pointer text-sm font-bold text-indigo-200">
              {es ? 'Vista previa en ficha' : 'Preview in entry'}
            </summary>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="break-words text-sm font-bold text-white">{selectedEntry?.name}</h3>
                <p className="text-xs text-slate-400">
                  {es ? 'Se actualiza mientras escribes.' : 'Updates as you type.'}
                </p>
              </div>
              <label className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-300">
                {es ? 'Idioma de vista previa' : 'Preview language'}
                <select
                  value={previewLang ?? lang}
                  onChange={event => setPreviewLang(event.target.value === 'es' ? 'es' : 'en')}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-white"
                >
                  <option value="es">Español</option>
                  <option value="en">English</option>
                </select>
              </label>
            </div>
            <PeptideProtocolDetails
              lang={previewLang ?? lang}
              protocol={protocol}
              productLabel={REVIEWED_RESEARCH.get(id)?.productLabel}
              initiallyOpen
            />
          </details>
          <button type="submit" disabled={!dirty || saving || status === 'conflict'}
            className="rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            {saving ? (es ? 'Publicando…' : 'Publishing…') : (es ? 'Publicar en ficha' : 'Publish to entry')}
          </button>
        </form>
      )}
      {status && <p role="status" className="text-sm text-slate-300">{message[status]}</p>}
      {(status === 'loadError' || status === 'conflict') && (
        <button type="button" onClick={() => { if (confirmDiscard()) setReload(value => value + 1); }}
          className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200">
          {es ? 'Recargar ficha' : 'Reload entry'}
        </button>
      )}
    </section>
  );
}
