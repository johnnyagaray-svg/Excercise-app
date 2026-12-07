import { useEffect, useState } from 'react';
import { BookOpen, CalendarDays, Calculator, FlaskConical, LayoutDashboard, Layers3, MapPin, Trash2 } from 'lucide-react';
import type { Lang } from './i18n';
import { PEPTIDE_CATEGORIES, PEPTIDE_LIBRARY } from './peptides-data';
import { BODY_AREAS, GUIDES, GUIDE_GROUPS, REFERENCE_STACKS } from './peptide-tools-content';
import { calendarFile, convertSolution, isCalendarDate, scheduleEvents } from './peptide-tools-logic';
import type { ConversionInput, Frequency, SchedulePlan } from './peptide-tools-logic';
import { preloadGoogleCalendar, updateGoogleCalendar, usePeptideSchedules } from './peptide-schedule-client';
import PeptideLibraryPage from './PeptideLibraryPage';

const TOOLS = [
  { id: 'panel', title: ['Panel', 'Overview'], icon: LayoutDashboard },
  { id: 'library', title: ['Péptidos', 'Peptides'], icon: FlaskConical },
  { id: 'schedule', title: ['Cronograma', 'Schedule'], icon: CalendarDays },
  { id: 'map', title: ['Mapa de aplicación', 'Application map'], icon: MapPin },
  { id: 'stacks', title: ['Biblioteca de stacks', 'Stack library'], icon: Layers3 },
  { id: 'calculator', title: ['Calculadora', 'Calculator'], icon: Calculator },
  { id: 'learn', title: ['Aprende', 'Learn'], icon: BookOpen }
] as const;

type Section = typeof TOOLS[number]['id'];
type Locale = { lang: Lang; tr: (es: string, en: string) => string };
type Area = typeof BODY_AREAS[number]['id'];
type Application = { id: string; area: Area; date: string; note: string };
type SavedStack = { id: string; title: string; entries: number[] };

const card = 'rounded-2xl border border-slate-800 bg-slate-900 p-4 sm:p-6';
const field = 'min-w-0 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-blue-400';
const button = 'rounded-xl border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-400';
const primary = 'rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-500 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-blue-300';
const grid = 'grid gap-4 lg:grid-cols-2';
const heading = 'text-xl font-bold tracking-tight text-white';
const subtle = 'text-sm text-slate-400';
const initialConversion: ConversionInput = { mass: '', volume: '', target: '', unit: 'mcg', capacity: '1' };
const peptideName = (id: number) => PEPTIDE_LIBRARY.find(entry => entry.id === id)?.name;
const names = (ids: readonly number[]) => ids.map(peptideName).filter(Boolean).join(' · ');

function localDate() {
  const day = new Date();
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
}

function readList<T>(key: string): T[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function PeptidePicker({ selected, change, tr }: Locale & { selected: number[]; change: (ids: number[]) => void }) {
  const [query, setQuery] = useState('');
  const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const matches = PEPTIDE_LIBRARY.filter(entry => normalize(entry.name + ' ' + entry.sourceCategory).includes(normalize(query.trim())));
  return <div className="space-y-2">
    <input className={field} value={query} aria-label={tr('Buscar fichas', 'Search entries')} placeholder={tr('Buscar por nombre o categoría', 'Search by name or category')} onChange={e => setQuery(e.target.value)} />
    <div className="grid max-h-48 gap-1 overflow-auto rounded-xl border border-slate-800 p-2 sm:grid-cols-2">
      {matches.length === 0 && <p className={subtle}>{tr('Sin resultados', 'No results')}</p>}
      {matches.map(entry => <label key={entry.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-800">
        <input type="checkbox" checked={selected.includes(entry.id)} onChange={e => change(e.target.checked ? [...selected, entry.id] : selected.filter(id => id !== entry.id))} />
        {entry.name}
      </label>)}
    </div>
    {selected.length > 0 && <p className={subtle}>{names(selected)}</p>}
  </div>;
}

type ScheduleState = ReturnType<typeof usePeptideSchedules>;

function Schedule({ schedule, userId, ...locale }: Locale & { schedule: ScheduleState; userId: string }) {
  const { tr } = locale;
  const { plans, save, remove, googleClientId, whatsappAvailable } = schedule;
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; error?: boolean }>();
  const [calendarReady, setCalendarReady] = useState(false);
  const [calendarError, setCalendarError] = useState(false);
  useEffect(() => {
    if (!googleClientId) return;
    let active = true;
    void preloadGoogleCalendar().then(() => { if (active) setCalendarReady(true); },
      () => { if (active) setCalendarError(true); });
    return () => { active = false; };
  }, [googleClientId]);
  const [step, setStep] = useState(0);
  const [planId, setPlanId] = useState<string>(() => crypto.randomUUID());
  const [title, setTitle] = useState('');
  const [start, setStart] = useState(localDate);
  const [end, setEnd] = useState(localDate);
  const [frequency, setFrequency] = useState<Frequency>('once');
  const [entries, setEntries] = useState<number[]>([]);
  const [whatsappOn, setWhatsappOn] = useState(false);
  const [phone, setPhone] = useState('');
  const [time, setTime] = useState('09:00');
  const [consent, setConsent] = useState(false);
  const [zone, setZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone);
  const phoneValid = /^\+[1-9]\d{7,14}$/.test(phone.trim());
  const canSave = !whatsappOn || (whatsappAvailable && phoneValid && Boolean(time) && consent);
  const steps = [tr('Selección', 'Selection'), tr('Configuración', 'Settings'), tr('Vista previa', 'Preview'), tr('Exportar', 'Export')];
  const draft: SchedulePlan = { id: planId, title: title.trim(), start, end: frequency === 'once' ? start : end, frequency, entries };
  if (whatsappOn && canSave) draft.whatsapp = { phone: phone.trim(), time, zone, consent: true };
  const events = scheduleEvents(draft);

  function edit(plan: SchedulePlan) {
    setPlanId(plan.id);
    setTitle(plan.title);
    setStart(plan.start);
    setEnd(plan.end);
    setFrequency(plan.frequency);
    setEntries(plan.entries);
    setWhatsappOn(Boolean(plan.whatsapp));
    setTime(plan.whatsapp?.time ?? '09:00');
    setZone(plan.whatsapp?.zone ?? Intl.DateTimeFormat().resolvedOptions().timeZone);
    setConsent(Boolean(plan.whatsapp?.consent));
    setPhone(plan.whatsapp?.phone ?? '');
    setNotice(undefined);
    setStep(0);
  }

  async function perform(action: () => Promise<void>, success: string, failure: string) {
    setBusy(true);
    setNotice(undefined);
    try {
      await action();
      setNotice({ text: success });
    } catch {
      setNotice({ text: failure, error: true });
    } finally {
      setBusy(false);
    }
  }

  function storePlan() {
    if (draft.title && events.length && canSave) void perform(() => save(draft),
      tr('Cronograma guardado.', 'Schedule saved.'),
      tr('No se pudo guardar el cronograma.', 'Could not save the schedule.'));
  }

  function syncCalendar(plan: SchedulePlan, deleting: boolean) {
    if (!googleClientId) return;
    void perform(() => updateGoogleCalendar(googleClientId, userId, plan, deleting,
      tr('Recordatorio de Muscle House', 'Muscle House reminder')),
      deleting ? tr('Evento retirado del calendario seleccionado.', 'Event removed from the selected calendar.')
        : tr('Cronograma sincronizado con Google Calendar.', 'Schedule synced to Google Calendar.'),
      tr('Google Calendar no completó la solicitud. Inténtalo de nuevo.', 'Google Calendar did not complete the request. Try again.'));
  }

  function newPlan() {
    const date = localDate();
    edit({ id: crypto.randomUUID(), title: '', start: date, end: date, frequency: 'once', entries: [] });
  }

  function download(plan: SchedulePlan) {
    const url = URL.createObjectURL(new Blob([calendarFile(scheduleEvents(plan))], { type: 'text/calendar;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'muscle-house-cronograma.ics';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className={grid}>
    <section className={card + ' space-y-4'}>
      <div className="flex flex-wrap justify-between gap-2"><div><h2 className={heading}>{tr('Cronograma', 'Schedule')}</h2><p className={subtle}>{tr('Planifica recordatorios con tus propias fechas.', 'Plan reminders using your own dates.')}</p></div>
        <button type="button" className={button} onClick={newPlan}>{tr('Nuevo', 'New')}</button>
      </div>
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label={tr('Pasos', 'Steps')}>
        {steps.map((label, index) => <li key={label}><button type="button" className={button + ' w-full ' + (step === index ? 'border-blue-400 bg-blue-950' : '')} aria-current={step === index ? 'step' : undefined} disabled={index > step} onClick={() => setStep(index)}>{label}</button></li>)}
      </ol>
      {step === 0 && <PeptidePicker {...locale} selected={entries} change={setEntries} />}
      {step === 1 && <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 sm:col-span-2"><span>{tr('Nombre del recordatorio', 'Reminder name')}</span><input className={field} maxLength={100} value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label className="space-y-1"><span>{tr('Fecha inicial', 'Start date')}</span><input className={field} type="date" value={start} onChange={e => { setStart(e.target.value); if (e.target.value > end) setEnd(e.target.value); }} /></label>
        <label className="space-y-1"><span>{tr('Frecuencia', 'Frequency')}</span><select className={field} value={frequency} onChange={e => setFrequency(e.target.value as Frequency)}>
          <option value="once">{tr('Una vez', 'Once')}</option><option value="daily">{tr('Diaria', 'Daily')}</option><option value="weekly">{tr('Semanal', 'Weekly')}</option>
        </select></label>
        {frequency !== 'once' && <label className="space-y-1"><span>{tr('Fecha final', 'End date')}</span><input className={field} type="date" min={start} value={end} onChange={e => setEnd(e.target.value)} /></label>}
        <div className="space-y-3 rounded-xl border border-slate-800 p-3 sm:col-span-2">
          <label className="flex items-center gap-2 font-semibold">
            <input type="checkbox" checked={whatsappOn} disabled={!whatsappAvailable && !whatsappOn}
              onChange={e => { setWhatsappOn(e.target.checked); if (!e.target.checked) setConsent(false); }} />
            {tr('Recordatorios automáticos por WhatsApp', 'Automatic WhatsApp reminders')}
          </label>
          {!whatsappAvailable && <p className={subtle}>{tr('WhatsApp no está configurado en este momento.', 'WhatsApp is currently unavailable.')}</p>}
          {whatsappOn && <>
            <label className="block space-y-1"><span>{tr('Tu número de WhatsApp con código de país', 'Your WhatsApp number with country code')}</span>
              <input className={field} type="tel" placeholder="+593" maxLength={16} value={phone}
                onChange={e => { setPhone(e.target.value); setConsent(false); }} />
            </label>
            <label className="block space-y-1"><span>{tr('Hora del recordatorio', 'Reminder time')} ({zone})</span>
              <input className={field} type="time" value={time} onChange={e => setTime(e.target.value)} />
            </label>
            <label className="flex items-start gap-2 text-sm"><input className="mt-1" type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
              {tr('Este número es mío. Acepto recibir un recordatorio de Muscle House por WhatsApp en cada fecha futura de este cronograma.',
                'This is my number. I agree to receive a Muscle House WhatsApp reminder for each future date in this schedule.')}
            </label>
            <p className={subtle}>{tr('El mensaje es genérico. Puedes desactivar los recordatorios al editar el cronograma.', 'The message is generic. You can turn reminders off by editing the schedule.')}</p>
          </>}
        </div>
        {!events.length && <p role="alert" className="text-sm text-amber-300">{tr('Elige un rango válido de hasta 366 días.', 'Choose a valid range of up to 366 days.')}</p>}
      </div>}
      {step === 2 && <div className="space-y-2">
        <h3 className="font-bold">{title.trim()} <span className={subtle}>· {events.length} {tr('fechas', 'dates')}</span></h3>
        <ul className="max-h-56 space-y-1 overflow-auto">{events.map(event => <li className="rounded-lg bg-slate-950 px-3 py-2 text-sm" key={event.uid}><time dateTime={event.date}>{event.date}</time></li>)}</ul>
      </div>}
      {step === 3 && <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} disabled={busy || schedule.loading || !canSave || !draft.title || !events.length} onClick={storePlan}>{tr('Guardar cronograma', 'Save schedule')}</button>
        <button type="button" className={button} onClick={() => download(draft)}>{tr('Descargar calendario (.ics)', 'Download calendar (.ics)')}</button>
      </div>}
      <div className="flex flex-wrap justify-between gap-2 border-t border-slate-800 pt-3">
        <button type="button" className={button} onClick={() => setStep(step - 1)} disabled={step === 0}>{tr('Atrás', 'Back')}</button>
        {step < 3 && <button type="button" className={primary} disabled={busy || (step > 0 && (!draft.title || !events.length || !canSave))} onClick={() => setStep(step + 1)}>{tr('Continuar', 'Continue')}</button>}
      </div>
    </section>
    <section className={card + ' space-y-3'}>
      <h2 className={heading}>{tr('Mis cronogramas', 'My schedules')}</h2>
      {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'text-sm text-amber-300' : 'text-sm text-emerald-300'}>{notice.text}</p>}
      {calendarError && <p role="alert" className={subtle}>{tr('No se pudo cargar Google Calendar.', 'Google Calendar could not load.')}</p>}
      {schedule.error && <button type="button" className={button} onClick={schedule.reload}>{tr('Volver a cargar cronogramas', 'Reload schedules')}</button>}
      {schedule.loading && <p role="status" className={subtle}>{tr('Cargando cronogramas…', 'Loading schedules…')}</p>}
      {!schedule.error && !schedule.loading && plans.length === 0 && <p className={subtle}>{tr('Todavía no tienes cronogramas guardados.', 'You have no saved schedules yet.')}</p>}
      {googleClientId && <p className={subtle}>{tr('Después de editar, vuelve a sincronizar. El evento del calendario muestra un título genérico.',
        'Sync again after editing. Calendar events use a generic title.')}</p>}
      {plans.map(plan => <div key={plan.id} className="space-y-2 rounded-xl border border-slate-800 p-3">
        <div className="font-bold">{plan.title}</div>
        <div className={subtle}>{plan.start}{plan.end !== plan.start ? ` – ${plan.end}` : ''}</div>
        {plan.whatsapp && <div className={subtle}>WhatsApp · {plan.whatsapp.time} ({plan.whatsapp.zone})</div>}
        {plan.entries.length > 0 && <div className={subtle}>{names(plan.entries)}</div>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={button} disabled={busy} onClick={() => edit(plan)}>{tr('Editar', 'Edit')}</button>
          <button type="button" className={button} onClick={() => download(plan)}>.ics</button>
          {googleClientId && <>
            <button type="button" className={button} disabled={busy || !calendarReady} onClick={() => syncCalendar(plan, false)}>
              {tr('Sincronizar con Google Calendar', 'Sync to Google Calendar')}
            </button>
            <button type="button" className={button} disabled={busy || !calendarReady} onClick={() => syncCalendar(plan, true)}>
              {tr('Retirar de Google Calendar', 'Remove from Google Calendar')}
            </button>
          </>}
          <button type="button" className={button} disabled={busy} aria-label={tr('Eliminar ', 'Delete ') + plan.title}
            onClick={() => {
              const warning = googleClientId
                ? tr('¿Eliminar el cronograma de Muscle House? Retira primero cualquier evento sincronizado con Google Calendar.',
                    'Delete this Muscle House schedule? Remove any synced Google Calendar event first.')
                : tr('¿Eliminar este cronograma?', 'Delete this schedule?');
              if (window.confirm(warning)) void perform(() => remove(plan.id),
                tr('Cronograma eliminado.', 'Schedule deleted.'),
                tr('No se pudo eliminar el cronograma.', 'Could not delete the schedule.'));
            }}><Trash2 size={16} /></button>
        </div>
      </div>)}
    </section>
  </div>;
}

function ApplicationMap({ logs, save, ...locale }: Locale & { logs: Application[]; save: (items: Application[]) => boolean }) {
  const { tr } = locale;
  const [area, setArea] = useState<Area>('abdomen-left');
  const [date, setDate] = useState(localDate);
  const [note, setNote] = useState('');
  const [period, setPeriod] = useState<'week' | 'all'>('week');
  const firstDate = new Date(localDate() + 'T00:00:00Z');
  firstDate.setUTCDate(firstDate.getUTCDate() - 6);
  const filtered = logs.filter(log => period === 'all' || log.date >= firstDate.toISOString().slice(0, 10)).sort((a, b) => b.date.localeCompare(a.date));
  const label = (region: Area) => {
    const areaLabel = BODY_AREAS.find(item => item.id === region)?.label;
    return areaLabel ? tr(areaLabel[0], areaLabel[1]) : region;
  };
  return <div className={grid}>
    <section className={card + ' space-y-4'}>
      <div><h2 className={heading}>{tr('Mapa y registro', 'Map and log')}</h2><p className={subtle}>{tr('Diario retrospectivo personal: elige la zona de una aplicación ya realizada. Este mapa no indica puntos ni técnicas de aplicación.', 'Personal retrospective log: select the area of an application that has already happened. This map does not indicate application points or techniques.')}</p></div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="relative mx-auto h-64 w-40 rounded-2xl bg-slate-950" role="group" aria-label={tr('Mapa frontal del cuerpo', 'Front body map')}>
          <div aria-hidden className="absolute inset-0">
            <div className="absolute left-1/2 top-3 h-10 w-10 -translate-x-1/2 rounded-full bg-slate-700" />
            <div className="absolute left-1/2 top-14 h-24 w-16 -translate-x-1/2 rounded-[30%] bg-slate-700" />
            <div className="absolute left-8 top-16 h-20 w-5 rotate-12 rounded-full bg-slate-700" />
            <div className="absolute right-8 top-16 h-20 w-5 -rotate-12 rounded-full bg-slate-700" />
            <div className="absolute bottom-7 left-[53px] h-24 w-6 rotate-3 rounded-full bg-slate-700" />
            <div className="absolute bottom-7 right-[53px] h-24 w-6 -rotate-3 rounded-full bg-slate-700" />
          </div>
          {BODY_AREAS.map(item => <button type="button" key={item.id} title={label(item.id)} aria-label={label(item.id)} aria-pressed={area === item.id} onClick={() => setArea(item.id)}
            style={{ left: item.x + '%', top: item.y + '%' }} className={`absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 text-xs focus-visible:outline-2 focus-visible:outline-white ${area === item.id ? 'border-white bg-blue-600' : 'border-blue-300 bg-slate-950 hover:bg-blue-800'}`}>+</button>)}
        </div>
        <form className="space-y-3" onSubmit={event => {
          event.preventDefault();
          if (isCalendarDate(date) && date <= localDate() && save([{ id: crypto.randomUUID(), area, date, note: note.trim() }, ...logs])) setNote('');
        }}>
          <label className="block space-y-1"><span>{tr('Zona', 'Area')}</span><select className={field} value={area} onChange={e => setArea(e.target.value as Area)}>
            {BODY_AREAS.map(item => <option key={item.id} value={item.id}>{label(item.id)}</option>)}
          </select></label>
          <label className="block space-y-1"><span>{tr('Fecha', 'Date')}</span><input className={field} type="date" required max={localDate()} value={date} onChange={e => setDate(e.target.value)} /></label>
          <label className="block space-y-1"><span>{tr('Nota opcional', 'Optional note')}</span><textarea className={field} maxLength={250} rows={2} value={note} onChange={e => setNote(e.target.value)} /></label>
          <button className={primary}>{tr('Guardar registro', 'Save record')}</button>
        </form>
      </div>
    </section>
    <section className={card + ' space-y-3'}>
      <h2 className={heading}>{tr('Historial de zonas', 'Area history')}</h2>
      <div className="flex gap-2">
        <button type="button" className={button} aria-pressed={period === 'week'} onClick={() => setPeriod('week')}>{tr('Últimos 7 días', 'Last 7 days')}</button>
        <button type="button" className={button} aria-pressed={period === 'all'} onClick={() => setPeriod('all')}>{tr('Todo', 'All')}</button>
      </div>
      {filtered.length === 0 && <p className={subtle}>{tr('Sin registros en este período.', 'No records in this period.')}</p>}
      {filtered.map(log => <div className="flex items-start justify-between gap-2 rounded-xl border border-slate-800 p-3" key={log.id}>
        <div className="min-w-0 break-words"><div className="font-bold">{label(log.area)}</div><time className={subtle} dateTime={log.date}>{log.date}</time>{log.note && <p className="text-sm">{log.note}</p>}</div>
        <button type="button" className={button} aria-label={tr('Eliminar registro de ', 'Delete record for ') + log.date} onClick={() => save(logs.filter(item => item.id !== log.id))}><Trash2 size={16} /></button>
      </div>)}
    </section>
  </div>;
}

function Stacks({ stacks, save, ...locale }: Locale & { stacks: SavedStack[]; save: (items: SavedStack[]) => boolean }) {
  const { lang, tr } = locale;
  const [category, setCategory] = useState('all');
  const [mode, setMode] = useState<'reference' | 'personal'>('reference');
  const [title, setTitle] = useState('');
  const [entries, setEntries] = useState<number[]>([]);
  const groups = [...new Map(REFERENCE_STACKS.map(stack => [stack.group[0], stack.group])).values()];
  return <section className={card + ' space-y-4'}>
    <div>
      <h2 className={heading}>{tr('Biblioteca de stacks', 'Stack library')}</h2><p className={subtle}>{tr('Consulta la composición que figura en la fuente y guarda tus propias listas de fichas.', 'See the composition listed by the source and save your own lists of entries.')}</p>
    </div>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} aria-pressed={mode === 'reference'} onClick={() => setMode('reference')}>{tr('Catálogo de referencia', 'Reference catalog')}</button>
      <button type="button" className={button} aria-pressed={mode === 'personal'} onClick={() => setMode('personal')}>{tr('Mis listas', 'My lists')} ({stacks.length})</button>
    </div>
    {mode === 'reference' ? <>
      <label className="block max-w-sm space-y-1"><span>{tr('Categoría', 'Category')}</span><select className={field} value={category} onChange={e => setCategory(e.target.value)}>
        <option value="all">{tr('Todas', 'All')}</option>
        {groups.map(group => <option key={group[0]} value={group[0]}>{group[lang === 'es' ? 0 : 1]}</option>)}
      </select></label>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {REFERENCE_STACKS.filter(stack => category === 'all' || stack.group[0] === category).map(stack => <details key={stack.name} className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <summary className="cursor-pointer"><span className="font-bold text-white">{stack.name}</span><span className="ml-2 text-xs text-blue-300">{tr(stack.group[0], stack.group[1])}</span></summary>
          <ul className="mt-3 space-y-1 text-sm text-slate-300">
            {stack.entries.map(id => <li key={id}>{peptideName(id)}</li>)}
            {stack.other.map(name => <li key={name}>{name}</li>)}
          </ul>
          <p className="mt-2 text-xs text-slate-400">{tr('Composición de referencia pendiente de revisión clínica.', 'Reference composition pending clinical review.')}</p>
        </details>)}
      </div>
    </> : <div className={grid}>
      <form className="space-y-3" onSubmit={event => {
        event.preventDefault();
        if (title.trim() && entries.length && save([...stacks, { id: crypto.randomUUID(), title: title.trim(), entries }])) {
          setTitle('');
          setEntries([]);
        }
      }}>
        <label className="block space-y-1"><span>{tr('Nombre de la lista', 'List name')}</span><input className={field} required maxLength={100} value={title} onChange={e => setTitle(e.target.value)} /></label>
        <PeptidePicker {...locale} selected={entries} change={setEntries} />
        <button className={primary} disabled={!title.trim() || !entries.length}>{tr('Guardar lista', 'Save list')}</button>
      </form>
      <div className="space-y-2">
        {!stacks.length && <p className={subtle}>{tr('Aún no tienes listas guardadas.', 'You have no saved lists yet.')}</p>}
        {stacks.map(stack => <div key={stack.id} className="flex items-start justify-between gap-2 rounded-xl border border-slate-800 p-3">
          <div><p className="font-bold">{stack.title}</p><p className={subtle}>{names(stack.entries)}</p></div>
          <button type="button" className={button} aria-label={tr('Eliminar ', 'Delete ') + stack.title} onClick={() => save(stacks.filter(item => item.id !== stack.id))}><Trash2 size={16} /></button>
        </div>)}
      </div>
    </div>}
  </section>;
}

type Favorite = { id: string; input: ConversionInput };

function SolutionCalculator({ favorites, save, ...locale }: Locale & { favorites: Favorite[]; save: (items: Favorite[]) => boolean }) {
  const { lang, tr } = locale;
  const [tab, setTab] = useState<'calculation' | 'table' | 'labels'>('calculation');
  const [input, setInput] = useState(initialConversion);
  const result = convertSolution(input);
  const df = new Intl.NumberFormat(lang, { maximumSignificantDigits: 5 });
  const inputs = [
    ['mass', tr('Cantidad total (mg)', 'Total mass (mg)')],
    ['volume', tr('Volumen de la solución (mL)', 'Solution volume (mL)')],
    ['target', tr('Cantidad a convertir', 'Amount to convert')],
    ['capacity', tr('Capacidad de referencia (mL)', 'Reference capacity (mL)')],
    ['graduationsPerMl', tr('Marcas por mL (opcional)', 'Marks per mL (optional)')]
  ] as const;
  const tabs = [
    ['calculation', tr('Conversión', 'Conversion')], ['table', tr('Tabla', 'Table')], ['labels', tr('Etiquetas y diluyentes', 'Labels and diluents')]
  ] as const;
  return <section className={card + ' space-y-4'}>
    <div><h2 className={heading}>{tr('Calculadora de concentración', 'Concentration calculator')}</h2><p className={subtle}>{tr('Convierte valores conocidos de una solución. Usa la cantidad y el volumen de la etiqueta.', 'Convert known solution values. Use the labeled amount and volume.')}</p></div>
    <div className="flex flex-wrap gap-2">{tabs.map(([id, label]) => <button type="button" key={id} className={button} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
    {tab === 'labels' ? <div className="space-y-2">
      <h3 className="font-bold">{tr('Datos que debes identificar', 'What to identify')}</h3>
      <p className={subtle}>{tr('Revisa la ficha del producto para identificar el diluyente específico, el volumen final y las condiciones de almacenamiento. La concentración se obtiene dividiendo la cantidad total por el volumen final.', 'Check the product reference for the specified diluent, final volume and storage conditions. Concentration is total mass divided by final volume.')}</p>
    </div> : <div className={grid}>
      <div className="grid gap-3 sm:grid-cols-2">
        {inputs.map(([key, label]) => <label className="block space-y-1" key={key}>
          <span>{label}</span><input className={field} inputMode="decimal" value={input[key] ?? ''} onChange={e => setInput({ ...input, [key]: e.target.value })} />
        </label>)}
        <label className="block space-y-1"><span>{tr('Unidad de la cantidad', 'Amount unit')}</span><select className={field} value={input.unit} onChange={e => setInput({ ...input, unit: e.target.value as ConversionInput['unit'] })}><option value="mcg">mcg</option><option value="mg">mg</option></select></label>
      </div>
      <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 p-4" aria-live="polite">
        {!result ? <p className={subtle}>{tr('Ingresa valores numéricos mayores que cero.', 'Enter numeric values greater than zero.')}</p> : <>
          <div><p className={subtle}>{tr('Volumen equivalente', 'Equivalent volume')}</p><p className="text-3xl font-black text-blue-300">{df.format(result.measuredMl)} mL</p></div>
          {result.marks !== null && <p>{df.format(result.marks)} {tr('marcas de la escala ingresada', 'marks on the entered scale')}</p>}
          <p>{df.format(result.concentration)} mg/mL · {result.portionCount} {tr('porciones completas', 'whole portions')}</p>
          {result.exceedsCapacity && <p className="text-sm text-amber-300">{tr('El volumen supera la capacidad indicada.', 'The volume exceeds the entered capacity.')}</p>}
          {result.exceedsAvailable && <p className="text-sm text-amber-300">{tr('La cantidad supera el contenido total.', 'The amount exceeds the total content.')}</p>}
          {tab === 'table' && <table className="w-full text-left text-sm">
            <thead><tr><th>{tr('Fracción de la cantidad', 'Fraction of amount')}</th><th>{tr('Volumen (mL)', 'Volume (mL)')}</th></tr></thead>
            <tbody>{[0.25, 0.5, 0.75, 1].map(fraction => <tr className="border-t border-slate-800" key={fraction}><td>{fraction * 100}%</td><td>{df.format(result.measuredMl * fraction)}</td></tr>)}</tbody>
          </table>}
          <button type="button" className={button} onClick={() => save([{ id: crypto.randomUUID(), input }, ...favorites])}>{tr('Guardar valores', 'Save values')}</button>
        </>}
      </div>
    </div>}
    {favorites.length > 0 && <div className="space-y-2">
      <h3 className="font-bold">{tr('Valores guardados', 'Saved values')}</h3>
      <div className="flex flex-wrap gap-2">{favorites.map(favorite => <div key={favorite.id} className="flex gap-1">
        <button type="button" className={button} onClick={() => { setInput(favorite.input); setTab('calculation'); }}>{favorite.input.mass} mg / {favorite.input.volume} mL · {favorite.input.target} {favorite.input.unit}</button>
        <button type="button" className={button} aria-label={tr('Eliminar valores guardados', 'Delete saved values')} onClick={() => save(favorites.filter(item => item.id !== favorite.id))}><Trash2 size={14} /></button>
      </div>)}</div>
    </div>}
  </section>;
}

function Learn({ tr }: Locale) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState(-1);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matches = GUIDES.filter(guide => {
    if (group !== -1 && guide.group !== group) return false;
    if (!normalizedQuery) return true;
    const titleText = tr(guide.title[0], guide.title[1]).toLocaleLowerCase();
    const bodyText = tr(guide.body[0], guide.body[1]).toLocaleLowerCase();
    const sectionsText = guide.sections
      .map(s => `${tr(s.heading[0], s.heading[1])} ${tr(s.text[0], s.text[1])}`)
      .join(' ')
      .toLocaleLowerCase();
    return (
      titleText.includes(normalizedQuery) ||
      bodyText.includes(normalizedQuery) ||
      sectionsText.includes(normalizedQuery)
    );
  });

  return <section className={card + ' space-y-5'}>
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={heading}>{tr('Aprende', 'Learn')}</h2>
        <span className="rounded-full border border-blue-500/30 bg-blue-500/15 px-3 py-1 text-xs font-bold text-blue-200">
          {matches.length} / {GUIDES.length} {tr('guías', 'guides')}
        </span>
      </div>
      <p className={subtle}>
        {tr(
          'Guías educativas completas para interpretar fichas, presentaciones, estudios científicos y buenas prácticas de registro.',
          'Comprehensive educational guides for reading reference entries, product formats, scientific studies, and safe logging practices.'
        )}
      </p>
    </div>

    <div className="grid gap-2 sm:grid-cols-2">
      <input
        className={field}
        aria-label={tr('Buscar guías', 'Search guides')}
        placeholder={tr('Buscar por título o contenido…', 'Search by title or topic…')}
        value={query}
        onChange={e => setQuery(e.target.value)}
      />
      <select
        className={field}
        aria-label={tr('Filtrar por tema', 'Filter by topic')}
        value={group}
        onChange={e => setGroup(Number(e.target.value))}
      >
        <option value={-1}>{tr('Todos los temas', 'All topics')} ({GUIDES.length})</option>
        {GUIDE_GROUPS.map((item, index) => (
          <option key={item[0]} value={index}>
            {tr(item[0], item[1])} ({GUIDES.filter(g => g.group === index).length})
          </option>
        ))}
      </select>
    </div>

    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        aria-pressed={group === -1}
        onClick={() => setGroup(-1)}
        className={`rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors ${
          group === -1
            ? 'border-blue-500/70 bg-blue-600/25 text-white'
            : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
        }`}
      >
        {tr('Todos', 'All')} ({GUIDES.length})
      </button>
      {GUIDE_GROUPS.map((item, index) => (
        <button
          key={item[0]}
          type="button"
          aria-pressed={group === index}
          onClick={() => setGroup(index)}
          className={`rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors ${
            group === index
              ? 'border-blue-500/70 bg-blue-600/25 text-white'
              : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
          }`}
        >
          {tr(item[0], item[1])} ({GUIDES.filter(g => g.group === index).length})
        </button>
      ))}
    </div>

    {!matches.length && <p className={subtle}>{tr('No se encontraron guías.', 'No guides found.')}</p>}

    <div className="grid gap-3 md:grid-cols-2">
      {matches.map(guide => {
        const topic = GUIDE_GROUPS[guide.group];
        return (
          <details
            key={guide.title[0]}
            className="group rounded-2xl border border-slate-800 bg-slate-950 p-4 sm:p-5 open:border-blue-500/40 transition-colors"
          >
            <summary className="cursor-pointer list-none space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-lg border border-blue-500/30 bg-blue-500/15 px-2 py-0.5 text-[11px] font-bold text-blue-300">
                  {tr(topic[0], topic[1])}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {guide.readMinutes} min · {guide.sections.length} {tr('secciones', 'sections')}
                </span>
              </div>
              <div className="text-base font-black text-white group-hover:text-blue-200 transition-colors">
                {tr(guide.title[0], guide.title[1])}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-400">
                {tr(guide.body[0], guide.body[1])}
              </p>
              <div className="text-xs font-bold text-blue-400 group-open:hidden">
                {tr('Leer guía completa →', 'Read full guide →')}
              </div>
            </summary>

            <div className="mt-4 space-y-4 border-t border-slate-800 pt-4">
              {guide.sections.map(sec => (
                <div key={sec.heading[0]} className="space-y-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-blue-300">
                    {tr(sec.heading[0], sec.heading[1])}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-300">
                    {tr(sec.text[0], sec.text[1])}
                  </p>
                </div>
              ))}

              <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-3.5 space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  {tr('Puntos clave', 'Key takeaways')}
                </div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200 list-disc pl-4">
                  {guide.keyTakeaways.map(point => (
                    <li key={point[0]}>{tr(point[0], point[1])}</li>
                  ))}
                </ul>
              </div>
            </div>
          </details>
        );
      })}
    </div>
  </section>;
}

export function DashboardPeptideSchedule({ lang, userId }: { lang: Lang; userId: string }) {
  const schedule = usePeptideSchedules(userId);
  const tr: Locale['tr'] = (es, en) => lang === 'es' ? es : en;
  const upcoming = schedule.plans.flatMap(scheduleEvents).filter(event => event.date >= localDate())
    .sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  return <section className={card + ' space-y-3 text-slate-200'}>
    <h2 className={heading}>{tr('Cronograma de péptidos', 'Peptide schedule')}</h2>
    {schedule.loading ? <p className={subtle} role="status">{tr('Cargando cronogramas…', 'Loading schedules…')}</p>
      : schedule.error ? <button type="button" className={button} onClick={schedule.reload}>{tr('Volver a cargar cronogramas', 'Reload schedules')}</button>
      : upcoming.length ? <ul className="space-y-1">{upcoming.map(event => <li key={event.uid} className="flex justify-between gap-3 rounded-lg bg-slate-950 px-3 py-2 text-sm">
        <span className="min-w-0 break-words">{event.title}</span><time className={subtle} dateTime={event.date}>{event.date}</time>
      </li>)}</ul> : <p className={subtle}>{tr('Aún no tienes fechas próximas.', 'You have no upcoming dates yet.')}</p>}
    <details className="space-y-3">
      <summary className="cursor-pointer font-semibold text-blue-300">{tr('Gestionar cronograma', 'Manage schedule')}</summary>
      <Schedule lang={lang} tr={tr} schedule={schedule} userId={userId} />
    </details>
  </section>;
}

export default function PeptideToolsPage({ lang, userId }: { lang: Lang; userId: string }) {
  const [section, setSection] = useState<Section>('panel');
  const [notice, setNotice] = useState<'saved' | 'error' | null>(null);
  const key = (name: string) => `muscle-house:peptide-tools:v1:${encodeURIComponent(userId)}:${name}`;
  const schedule = usePeptideSchedules(userId);
  const { plans } = schedule;
  const [logs, setLogs] = useState(() => readList<Application>(key('areas')));
  const [stacks, setStacks] = useState(() => readList<SavedStack>(key('stacks')));
  const [favorites, setFavorites] = useState(() => readList<Favorite>(key('conversions')));

  useEffect(() => {
    setLogs(readList<Application>(key('areas')));
    setStacks(readList<SavedStack>(key('stacks')));
    setFavorites(readList<Favorite>(key('conversions')));
    setNotice(null);
  }, [userId]);
  const tr = (es: string, en: string) => lang === 'es' ? es : en;
  const locale = { lang, tr };

  function saveList<T>(name: string, items: T[], update: (items: T[]) => void) {
    try {
      localStorage.setItem(key(name), JSON.stringify(items));
      update(items);
      setNotice('saved');
      return true;
    } catch {
      setNotice('error');
      return false;
    }
  }

  function open(target: Section) {
    setSection(target);
    setNotice(null);
  }

  const upcoming = section === 'panel' ? plans.flatMap(scheduleEvents).filter(event => event.date >= localDate()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5) : [];
  return <div className="space-y-4 text-slate-200">
    <nav className="flex flex-wrap gap-2" aria-label={tr('Herramientas de péptidos', 'Peptide tools')}>
      {TOOLS.map(({ id, title, icon: Icon }) => <button key={id} type="button" onClick={() => open(id)} aria-current={section === id ? 'page' : undefined}
        className={`${button} inline-flex items-center gap-2 ${section === id ? 'border-blue-500 bg-blue-950 text-white' : 'bg-slate-900'}`}><Icon size={16} aria-hidden />{tr(title[0], title[1])}</button>)}
    </nav>
    {notice && <p role={notice === 'error' ? 'alert' : 'status'} className={notice === 'error' ? 'text-sm text-amber-300' : 'text-sm text-emerald-300'}>
      {notice === 'error' ? tr('El navegador no pudo guardar este cambio.', 'Your browser could not save this change.') : tr('Guardado en este navegador.', 'Saved in this browser.')}
    </p>}
    {section === 'panel' && <>
      <section className="rounded-3xl border border-blue-900 bg-linear-to-br from-slate-900 via-slate-900 to-blue-950 p-5 sm:p-8">
        <h2 className="text-3xl font-black text-white">{tr('Péptidos en Muscle House', 'Peptides in Muscle House')}</h2>
        <p className="mt-2 text-slate-300">{tr('Consulta las fichas y organiza tus registros desde un solo lugar.', 'Browse the reference library and organize your records in one place.')}</p>
        <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {[[PEPTIDE_LIBRARY.length, tr('Fichas', 'Entries')], [PEPTIDE_CATEGORIES.length, tr('Categorías', 'Categories')], [plans.length, tr('Cronogramas', 'Schedules')], [logs.length, tr('Registros', 'Records')]].map(([value, label]) => <div key={label} className="rounded-xl border border-blue-900/60 bg-slate-950/60 p-3"><div className="text-2xl font-black text-white">{value}</div><div className={subtle}>{label}</div></div>)}
        </div>
      </section>
      <div className={grid}>
        <section className={card}><h3 className={heading}>{tr('Explorar herramientas', 'Explore tools')}</h3>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">{TOOLS.slice(1).map(({ id, title, icon: Icon }) => <button type="button" key={id} onClick={() => open(id)} className={button + ' flex items-center gap-2 text-left'}><Icon size={16} aria-hidden />{tr(title[0], title[1])}</button>)}</div>
        </section>
        <section className={card}><h3 className={heading}>{tr('Próximas fechas', 'Upcoming dates')}</h3>
          {upcoming.length ? <ul className="mt-3 space-y-2">{upcoming.map(event => <li key={event.uid} className="flex items-center justify-between gap-3 border-b border-slate-800 pb-2 text-sm"><span>{event.title}</span><time className={subtle} dateTime={event.date}>{event.date}</time></li>)}</ul> : <p className={subtle + ' mt-3'}>{tr('Aún no tienes fechas próximas.', 'You have no upcoming dates yet.')}</p>}
          <button type="button" onClick={() => open('schedule')} className={button + ' mt-3'}>{tr('Abrir cronograma', 'Open schedule')}</button>
        </section>
      </div>
    </>}
    {section === 'library' && <PeptideLibraryPage lang={lang} />}
    {section === 'schedule' && <Schedule {...locale} schedule={schedule} userId={userId} />}
    {section === 'map' && <ApplicationMap {...locale} logs={logs} save={items => saveList('areas', items, setLogs)} />}
    {section === 'stacks' && <Stacks {...locale} stacks={stacks} save={items => saveList('stacks', items, setStacks)} />}
    {section === 'calculator' && <SolutionCalculator {...locale} favorites={favorites} save={items => saveList('conversions', items, setFavorites)} />}
    {section === 'learn' && <Learn {...locale} />}
  </div>;
}
