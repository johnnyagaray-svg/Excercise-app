import { useEffect, useMemo, useState } from 'react';
import { PEPTIDE_PROTOCOL_LABELS, PEPTIDE_PROTOCOL_SECTIONS, type PeptideProtocol } from './catalog';
import {
  BookOpen,
  ExternalLink,
  FlaskConical,
  Search,
  ShieldAlert,
  Sparkles,
  Tag,
  X
} from 'lucide-react';
import { PEPTIDES_TEXT, type Lang } from './i18n';
import {
  FDA_COMPOUNDING_NAMES,
  FDA_COMPOUNDING_SOURCE,
  REVIEWED_RESEARCH,
  WORKBOOK_IDENTIFIERS,
  WORKBOOK_NOTES,
} from './peptide-research';
import {
  PEPTIDE_CATALOG_META,
  PEPTIDE_CATEGORIES,
  PEPTIDE_LIBRARY,
  type PeptideCategory,
  type PeptideEntry
} from './peptides-data';

type PeptideLibraryPageProps = {
  lang: Lang;
};

const RESEARCH_LEVELS = {
  computational: { es: 'Estudio computacional', en: 'Computational study' },
  preclinical: { es: 'Evidencia preclínica', en: 'Preclinical evidence' },
  human: { es: 'Estudio en personas', en: 'Human study' },
  label: { es: 'Prospecto de referencia', en: 'Reference prescribing information' },
  regulatory: { es: 'Revisión regulatoria', en: 'Regulatory review' },
  retracted: { es: 'Estudio retirado', en: 'Retracted study' },
};

function researchLinkCount(entry: PeptideEntry): number {
  const source = REVIEWED_RESEARCH.get(entry.id)?.source;
  const links = entry.research.sourceListedLinks;
  return links.length + (source && !links.includes(source.url) ? 1 : 0) + (FDA_COMPOUNDING_NAMES[entry.id] ? 1 : 0);
}

function formatResearchLinkLabel(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    if (host.includes('pubmed.ncbi.nlm.nih.gov')) {
      const pmid = cleanPath.split('/').filter(Boolean).at(-1);
      return pmid ? `PubMed · PMID ${pmid}` : host;
    }
    if (host.includes('pmc.ncbi.nlm.nih.gov') || cleanPath.includes('/pmc/articles/')) {
      const pmcid = cleanPath.split('/').filter(Boolean).at(-1);
      return pmcid ? `PMC · ${pmcid}` : host;
    }
    if (host.includes('clinicaltrials.gov')) {
      const nct = cleanPath.split('/').filter(Boolean).at(-1);
      return nct ? `ClinicalTrials.gov · ${nct}` : host;
    }
    if (host.includes('nejm.org')) {
      return `NEJM · ${cleanPath.split('/').filter(Boolean).at(-1) ?? 'Article'}`;
    }
    if (host.includes('sciencedirect.com')) {
      return `ScienceDirect · ${cleanPath.split('/').filter(Boolean).at(-1) ?? 'Article'}`;
    }
    return `${host}${cleanPath}`;
  } catch {
    return url;
  }
}

export default function PeptideLibraryPage({ lang }: PeptideLibraryPageProps) {
  const t = PEPTIDES_TEXT[lang];
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PeptideCategory | 'all'>('all');
  const [onlyNew, setOnlyNew] = useState(false);
  const [onlyWithStudies, setOnlyWithStudies] = useState(false);
  const [activeEntry, setActiveEntry] = useState<PeptideEntry | null>(null);
  const [protocolResult, setProtocolResult] = useState<{ id: number; text: PeptideProtocol | null } | null>(null);
  const activeId = activeEntry?.id;
  const activeProtocol = protocolResult?.id === activeId ? protocolResult?.text : undefined;
  const protocolLanguage = activeProtocol?.[lang] ? lang : lang === 'es' ? 'en' : 'es';
  const protocolText = activeProtocol?.[protocolLanguage];
  const reviewedResearch = activeEntry ? REVIEWED_RESEARCH.get(activeEntry.id) : undefined;
  const workbookIdentifier = activeEntry ? WORKBOOK_IDENTIFIERS[activeEntry.id] : undefined;
  const workbookNote = activeEntry ? WORKBOOK_NOTES[activeEntry.id] : undefined;
  const fdaCompoundingName = activeEntry ? FDA_COMPOUNDING_NAMES[activeEntry.id] : undefined;
  const additionalLinks = activeEntry?.research.sourceListedLinks.filter(url => url !== reviewedResearch?.source.url) ?? [];

  useEffect(() => {
    if (!activeId) return;
    const controller = new AbortController();
    setProtocolResult(null);
    fetch(`/api/peptide-protocols/${activeId}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error('Failed to load protocol');
        const text = await response.json() as PeptideProtocol;
        if (!controller.signal.aborted) setProtocolResult({ id: activeId, text });
      })
      .catch(() => {
        if (!controller.signal.aborted) setProtocolResult({ id: activeId, text: null });
      });
    return () => controller.abort();
  }, [activeId]);

  useEffect(() => {
    if (!activeEntry) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setActiveEntry(null);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeEntry]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<PeptideCategory, number>();
    for (const cat of PEPTIDE_CATEGORIES) counts.set(cat, 0);
    for (const entry of PEPTIDE_LIBRARY) {
      counts.set(entry.sourceCategory, (counts.get(entry.sourceCategory) ?? 0) + 1);
    }
    return counts;
  }, []);

  const stats = useMemo(() => {
    let newCount = 0;
    let withResearchCount = 0;
    for (const entry of PEPTIDE_LIBRARY) {
      if (entry.sourceNewBadge) newCount += 1;
      if (researchLinkCount(entry) > 0) withResearchCount += 1;
    }
    return {
      total: PEPTIDE_LIBRARY.length,
      categories: PEPTIDE_CATEGORIES.length,
      newCount,
      withResearchCount
    };
  }, []);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return PEPTIDE_LIBRARY.filter(entry => {
      if (selectedCategory !== 'all' && entry.sourceCategory !== selectedCategory) return false;
      if (onlyNew && !entry.sourceNewBadge) return false;
      if (onlyWithStudies && researchLinkCount(entry) === 0) return false;
      if (!query) return true;
      const localizedCat = t.categories[entry.sourceCategory].toLowerCase();
      return (
        entry.name.toLowerCase().includes(query) ||
        WORKBOOK_IDENTIFIERS[entry.id]?.toLowerCase().includes(query) ||
        entry.researchProfile?.aliases.some(alias => alias.toLowerCase().includes(query)) ||
        entry.sourceCategory.toLowerCase().includes(query) ||
        localizedCat.includes(query) ||
        entry.descriptionEs.toLowerCase().includes(query) ||
        entry.descriptionEn.toLowerCase().includes(query) ||
        entry.packageLabels.some(label => label.toLowerCase().includes(query))
      );
    });
  }, [search, selectedCategory, onlyNew, onlyWithStudies, t.categories]);

  const hasActiveFilters =
    search.trim().length > 0 || selectedCategory !== 'all' || onlyNew || onlyWithStudies;

  function handleClearFilters() {
    setSearch('');
    setSelectedCategory('all');
    setOnlyNew(false);
    setOnlyWithStudies(false);
  }

  return (
    <div className="space-y-6">
      {/* Header & KPI Summary */}
      <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/60 p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 text-[11px] font-bold text-indigo-200">
              <FlaskConical size={13} />
              <span>{t.badge}</span>
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              {t.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{t.subtitle}</p>
          </div>
          <a href={PEPTIDE_CATALOG_META.sourceUrl} target="_blank" rel="noopener noreferrer"
            className="inline-flex self-start items-center gap-2 rounded-xl border border-indigo-500/35 bg-slate-950/70 px-3 py-2 text-xs font-semibold text-indigo-200 hover:border-indigo-400/60">
            {t.sourceLibraryLink}
            <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>

        {/* Educational & Clinical Review Disclaimer */}
        <div className="rounded-2xl border border-amber-500/35 bg-amber-950/25 p-4 flex items-start gap-3">
          <ShieldAlert size={18} className="text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs leading-relaxed">
            <div className="font-bold text-amber-200">{t.disclaimerTitle}</div>
            <p className="text-amber-100/85">{t.disclaimerBody}</p>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="text-[11px] font-bold uppercase text-slate-400">{t.kpiTotal}</div>
            <div className="mt-1 text-2xl font-black text-white">{stats.total}</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="text-[11px] font-bold uppercase text-slate-400">{t.kpiCategories}</div>
            <div className="mt-1 text-2xl font-black text-blue-400">{stats.categories}</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="text-[11px] font-bold uppercase text-slate-400">{t.kpiNew}</div>
            <div className="mt-1 text-2xl font-black text-emerald-400">{stats.newCount}</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="text-[11px] font-bold uppercase text-slate-400">
              {t.kpiWithResearch}
            </div>
            <div className="mt-1 text-2xl font-black text-indigo-300">
              {stats.withResearchCount}
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Controls */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              type="text"
              aria-label={t.searchAria}
              placeholder={t.searchPlaceholder}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full rounded-2xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2.5 text-sm font-medium text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={onlyNew}
              onClick={() => setOnlyNew(prev => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                onlyNew
                  ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Sparkles size={13} />
              <span>
                {t.filterNewOnly} ({stats.newCount})
              </span>
            </button>
            <button
              type="button"
              aria-pressed={onlyWithStudies}
              onClick={() => setOnlyWithStudies(prev => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                onlyWithStudies
                  ? 'border-indigo-500/60 bg-indigo-500/20 text-indigo-200'
                  : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
              }`}
            >
              <BookOpen size={13} />
              <span>
                {t.filterWithLinks} ({stats.withResearchCount})
              </span>
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 px-3 py-2 text-xs font-bold text-slate-200 transition-colors"
              >
                {t.clearFilters}
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-pressed={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors ${
              selectedCategory === 'all'
                ? 'border-blue-500/70 bg-blue-600/25 text-white'
                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.filterAll} ({stats.total})
          </button>
          {PEPTIDE_CATEGORIES.map(category => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors ${
                  active
                    ? 'border-blue-500/70 bg-blue-600/25 text-white'
                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.categories[category]} ({categoryCounts.get(category) ?? 0})
              </button>
            );
          })}
        </div>

        <div className="text-xs font-semibold text-slate-400">
          {t.resultsCount(filteredEntries.length, stats.total)}
        </div>
      </section>

      {/* Catalog Grid */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-slate-900 p-10 text-center text-sm font-semibold text-slate-400">
          {t.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEntries.map(entry => {
            const linksCount = researchLinkCount(entry);
            return (
              <article
                key={entry.id}
                className="rounded-3xl border border-slate-800 bg-slate-900 p-5 flex flex-col justify-between gap-4 hover:border-slate-700 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-lg border border-blue-500/30 bg-blue-500/15 px-2 py-0.5 text-[11px] font-bold text-blue-300">
                          {t.categories[entry.sourceCategory]}
                        </span>
                        {entry.sourceNewBadge && (
                          <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-300">
                            {t.newBadge}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-white break-words">
                        {entry.name}
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono font-bold text-slate-500 shrink-0">
                      #{entry.id}
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {lang === 'en' ? entry.descriptionEn : entry.descriptionEs}
                  </p>

                  {/* Listed Package Labels */}
                  <div className="flex flex-wrap gap-1.5">
                    {entry.packageLabels.length > 0 ? (
                      entry.packageLabels.map(label => (
                        <span
                          key={label}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950 px-2 py-0.5 text-[11px] font-semibold text-slate-300"
                        >
                          <Tag size={11} className="text-slate-500" />
                          <span>{label}</span>
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] italic text-slate-500">{t.noPresentations}</span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                      linksCount > 0 ? 'text-indigo-300' : 'text-slate-500'
                    }`}
                  >
                    <BookOpen size={13} />
                    <span>{linksCount > 0 ? t.studiesCount(linksCount) : t.noListedLinks}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => setActiveEntry(entry)}
                    className="rounded-xl border border-blue-500/40 bg-blue-600/15 hover:bg-blue-600/25 px-3 py-1.5 text-xs font-bold text-blue-200 transition-colors"
                  >
                    {t.viewDetails}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {activeEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="peptide-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          onClick={() => setActiveEntry(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl border border-slate-700 bg-slate-900 p-5 sm:p-6 shadow-2xl space-y-5"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-blue-500/30 bg-blue-500/15 px-2.5 py-0.5 text-xs font-bold text-blue-300">
                    {t.categories[activeEntry.sourceCategory]}
                  </span>
                  {activeEntry.sourceNewBadge && (
                    <span className="rounded-lg border border-emerald-500/40 bg-emerald-500/20 px-2 py-0.5 text-[11px] font-black uppercase text-emerald-300">
                      {t.newBadge}
                    </span>
                  )}
                  <span className="text-xs font-mono text-slate-500">#{activeEntry.id}</span>
                </div>
                <h3
                  id="peptide-detail-title"
                  className="text-xl sm:text-2xl font-black text-white break-words"
                >
                  {activeEntry.name}
                </h3>
              </div>
              <button
                type="button"
                aria-label={t.closeModalAria}
                onClick={() => setActiveEntry(null)}
                className="rounded-xl border border-slate-700 bg-slate-950 p-2 text-slate-400 hover:text-white transition-colors shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            {/* Summary */}
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {t.summaryHeading}
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {lang === 'en' ? activeEntry.descriptionEn : activeEntry.descriptionEs}
              </p>
              {workbookIdentifier && (
                <p className="text-xs text-slate-400">
                  {lang === 'en' ? 'Catalog identifier' : 'Identificador en el catálogo'}
                  {' '}<span className="font-semibold text-slate-200">{workbookIdentifier}</span>
                </p>
              )}
              {workbookNote && <p className="text-sm leading-relaxed text-slate-300">{workbookNote[lang]}</p>}
            </div>

            <section className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-100">
                  {lang === 'en' ? 'Research profile' : 'Ficha de investigación'}
                </h3>
                {(reviewedResearch || activeEntry.researchProfile) && (
                  <span className="rounded-full border border-indigo-400/30 px-2.5 py-1 text-xs font-semibold text-indigo-200">
                    {RESEARCH_LEVELS[reviewedResearch?.level ?? 'preclinical'][lang]}
                  </span>
                )}
              </div>
              {activeEntry.researchProfile && (
                <dl className="grid gap-3 text-sm text-slate-200 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-bold text-slate-400">{lang === 'en' ? 'Classification' : 'Clasificación'}</dt>
                    <dd className="mt-1">{activeEntry.researchProfile.evidence[lang].classification}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold text-slate-400">{lang === 'en' ? 'Other names' : 'Otros nombres'}</dt>
                    <dd className="mt-1 break-words">{activeEntry.researchProfile.aliases.join(' · ')}</dd>
                  </div>
                </dl>
              )}
              {reviewedResearch || activeEntry.researchProfile ? (
                <>
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-indigo-200">{lang === 'en' ? 'Mechanism' : 'Mecanismo'}</h4>
                    <p className="text-sm leading-relaxed text-slate-200">
                      {reviewedResearch?.mechanism[lang] ?? activeEntry.researchProfile?.evidence[lang].mechanism}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-indigo-200">{lang === 'en' ? 'What the source reports' : 'Qué documenta la fuente'}</h4>
                    <p className="text-sm leading-relaxed text-slate-200">
                      {reviewedResearch?.findings[lang] ?? activeEntry.researchProfile?.evidence[lang].findings}
                    </p>
                    {activeEntry.researchProfile && (
                      <p className="text-xs leading-relaxed text-slate-400">{activeEntry.researchProfile.evidence[lang].limitations}</p>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-sm leading-relaxed text-slate-400">
                  {lang === 'en'
                    ? 'An in-depth mechanism and study summary is pending source review for this entry.'
                    : 'El mecanismo detallado y el resumen de estudios de esta ficha están pendientes de verificación.'}
                </p>
              )}
              {reviewedResearch && (
                <a href={reviewedResearch.source.url} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-200 underline underline-offset-4">
                  {reviewedResearch.source.name}
                  <ExternalLink size={13} className="shrink-0" aria-hidden="true" />
                </a>
              )}
            </section>

            {/* Presentations */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {t.presentationsHeading}
              </div>
              <div className="flex flex-wrap gap-2">
                {activeEntry.packageLabels.length > 0 ? (
                  activeEntry.packageLabels.map(label => (
                    <span
                      key={label}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-bold text-slate-200"
                    >
                      <Tag size={12} className="text-blue-400" />
                      <span>{label}</span>
                    </span>
                  ))
                ) : (
                  <span className="text-xs italic text-slate-500">{t.noPresentations}</span>
                )}
              </div>
            </div>

            <details className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
              <summary className="cursor-pointer text-sm font-bold text-slate-100">
                {lang === 'en' ? 'Protocols' : 'Protocolos'}
              </summary>
              {activeProtocol ? (
                <div className="grid gap-3">
                  {PEPTIDE_PROTOCOL_SECTIONS.map(key => {
                    const section = activeProtocol.sections[key];
                    const language = section[lang] ? lang : lang === 'es' ? 'en' : 'es';
                    return (
                      <section key={key} className="space-y-1 rounded-xl border border-slate-800 p-3">
                        <h4 className="text-xs font-bold text-slate-200">{PEPTIDE_PROTOCOL_LABELS[key][lang]}</h4>
                        {section[language] ? (
                          <p lang={language} className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-200">
                            {section[language]}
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
                  {activeProtocol === null
                    ? (lang === 'en' ? 'The protocol could not be loaded.' : 'No se pudo cargar el protocolo.')
                    : (lang === 'en' ? 'Loading protocol…' : 'Cargando protocolo…')}
                </p>
              )}
              {protocolText ? (
                <section className="space-y-1 rounded-xl border border-slate-800 p-3">
                  <h4 className="text-xs font-bold text-slate-200">{lang === 'es' ? 'Protocolo anterior' : 'Previous protocol'}</h4>
                  <p lang={protocolLanguage} className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-200">
                    {protocolText}
                  </p>
                </section>
              ) : null}
              {reviewedResearch?.productLabel && (
                <p className="text-xs leading-relaxed text-slate-400">
                  {lang === 'en' ? 'U.S. prescribing information for the named product: ' : 'Prospecto estadounidense del producto identificado: '}
                  <a href={reviewedResearch.productLabel.url} target="_blank" rel="noopener noreferrer"
                    className="text-indigo-200 underline underline-offset-4">
                    {reviewedResearch.productLabel.name}
                  </a>
                </p>
              )}
            </details>

            {/* Research Links */}
            {fdaCompoundingName && (
              <section className="space-y-2 rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                <h3 className="text-sm font-bold text-slate-100">
                  {lang === 'en' ? 'Compounding safety · U.S. FDA' : 'Seguridad de preparados magistrales · FDA de EE. UU.'}
                </h3>
                <p className="text-sm leading-relaxed text-slate-300">
                  {lang === 'en'
                    ? `The FDA describes possible safety risks or gaps in evidence for ${fdaCompoundingName} in its review of substances proposed for compounding.`
                    : `La FDA describe posibles riesgos o carencias de datos de seguridad para ${fdaCompoundingName} en su revisión de sustancias propuestas para preparaciones magistrales.`}
                </p>
                <a href={FDA_COMPOUNDING_SOURCE} target="_blank" rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-200 underline underline-offset-4">
                  {lang === 'en' ? 'FDA safety review' : 'Revisión de seguridad de la FDA'}
                  <ExternalLink size={13} className="shrink-0" aria-hidden="true" />
                </a>
              </section>
            )}
            {(additionalLinks.length > 0 || !reviewedResearch || activeEntry.research.unresolvedSourceLinks > 0) && (
            <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-2">
                <BookOpen size={15} />
                <span>{t.researchHeading}</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{t.researchDisclaimer}</p>

              {additionalLinks.length > 0 ? (
                <ul className="space-y-2">
                  {additionalLinks.map(url => (
                    <li key={url}>
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 hover:border-indigo-500/40 px-3 py-2 text-xs font-bold text-indigo-200 transition-colors"
                      >
                        <span className="truncate">{formatResearchLinkLabel(url)}</span>
                        <ExternalLink size={13} className="shrink-0 text-indigo-400" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : !reviewedResearch && (
                <p className="text-xs italic text-slate-500">{t.noResearchLinksDetail}</p>
              )}

              {activeEntry.research.unresolvedSourceLinks > 0 && (
                <p className="text-[11px] text-slate-400">
                  {t.unresolvedLinksNote(activeEntry.research.unresolvedSourceLinks)}
                </p>
              )}
            </div>
            )}

            {/* Modal Footer */}
            <div className="flex justify-end border-t border-slate-800 pt-2">
              <button
                type="button"
                onClick={() => setActiveEntry(null)}
                className="rounded-xl bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-bold text-white transition-colors"
              >
                {t.closeButton}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
