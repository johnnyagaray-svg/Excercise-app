import { PEPTIDE_PROTOCOL_LABELS, PEPTIDE_PROTOCOL_SECTIONS, type PeptideProtocol } from './catalog';
import type { Lang } from './i18n';

type PeptideProtocolDetailsProps = {
  lang: Lang;
  protocol: PeptideProtocol | null | undefined;
  productLabel?: { name: string; url: string };
  initiallyOpen?: boolean;
};

export function PeptideProtocolDetails({ lang, protocol, productLabel, initiallyOpen }: PeptideProtocolDetailsProps) {
  const fallback = lang === 'es' ? 'en' : 'es';
  const legacyLanguage = protocol?.[lang].trim() ? lang : fallback;
  const legacyText = protocol?.[legacyLanguage].trim();

  return (
    <details open={initiallyOpen} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
      <summary className="cursor-pointer text-sm font-bold text-slate-100">
        {lang === 'es' ? 'Protocolos' : 'Protocols'}
      </summary>
      {protocol ? (
        <div className="grid gap-3">
          {PEPTIDE_PROTOCOL_SECTIONS.map(key => {
            const section = protocol.sections[key];
            const language = section[lang].trim() ? lang : fallback;
            const text = section[language].trim();
            return (
              <section key={key} className="space-y-1 rounded-xl border border-slate-800 p-3">
                <h4 className="text-xs font-bold text-slate-200">{PEPTIDE_PROTOCOL_LABELS[key][lang]}</h4>
                {text ? (
                  <p lang={language} className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-200">
                    {text}
                  </p>
                ) : (
                  <p className="text-sm text-slate-400">{lang === 'es' ? 'Sin contenido publicado' : 'No published content'}</p>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <p role="status" className="text-sm text-slate-400">
          {protocol === null
            ? (lang === 'es' ? 'No se pudo cargar el protocolo.' : 'The protocol could not be loaded.')
            : (lang === 'es' ? 'Cargando protocolo…' : 'Loading protocol…')}
        </p>
      )}
      {legacyText && (
        <section className="space-y-1 rounded-xl border border-slate-800 p-3">
          <h4 className="text-xs font-bold text-slate-200">{lang === 'es' ? 'Protocolo anterior' : 'Previous protocol'}</h4>
          <p lang={legacyLanguage} className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-200">
            {legacyText}
          </p>
        </section>
      )}
      {productLabel && (
        <p className="text-xs leading-relaxed text-slate-400">
          {lang === 'es' ? 'Prospecto estadounidense del producto identificado ' : 'U.S. prescribing information for the named product '}
          <a href={productLabel.url} target="_blank" rel="noopener noreferrer"
            className="text-indigo-200 underline underline-offset-4">
            {productLabel.name}
          </a>
        </p>
      )}
    </details>
  );
}
