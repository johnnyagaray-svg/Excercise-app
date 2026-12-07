export type Frequency = 'once' | 'daily' | 'weekly';

export type SchedulePlan = {
  id: string;
  title: string;
  start: string;
  end: string;
  frequency: Frequency;
  entries: number[];
  whatsapp?: { phone: string; time: string; zone: string; consent: true };
};

export type ScheduleEvent = { date: string; title: string; uid: string };

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function scheduleEvents(plan: SchedulePlan): ScheduleEvent[] {
  if (!isCalendarDate(plan.start) || !isCalendarDate(plan.end)) return [];
  const start = new Date(plan.start + 'T00:00:00Z');
  const end = new Date(plan.end + 'T00:00:00Z');
  const days = (end.getTime() - start.getTime()) / 86_400_000;
  if (days < 0 || days > 365) return [];
  const step = { once: 366, daily: 1, weekly: 7 }[plan.frequency];
  if (!step) return [];
  const events: ScheduleEvent[] = [];
  for (let offset = 0; offset <= days; offset += step) {
    const date = new Date(start.getTime() + offset * 86_400_000).toISOString().slice(0, 10);
    events.push({ date, title: plan.title, uid: `${plan.id}-${date}` });
  }
  return events;
}

export function calendarFile(events: ScheduleEvent[], now = new Date()): string {
  const escape = (text: string) => text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[;,]/g, '\\$&');
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const encoder = new TextEncoder();
  function fold(line: string) {
    let output = '';
    let bytes = 0;
    for (const char of line) {
      const size = encoder.encode(char).length;
      if (bytes + size > 75) {
        output += '\r\n ';
        bytes = 1;
      }
      output += char;
      bytes += size;
    }
    return output;
  }
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Muscle House//Peptide Planner//EN', 'CALSCALE:GREGORIAN',
    ...events.flatMap(event => [
      'BEGIN:VEVENT', `UID:${event.uid}@muscle-house`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${event.date.replaceAll('-', '')}`, `SUMMARY:${escape(event.title)}`, 'END:VEVENT'
    ]),
    'END:VCALENDAR', ''
  ].map(fold).join('\r\n');
}

export type ConversionInput = {
  mass: string;
  volume: string;
  target: string;
  unit: 'mg' | 'mcg';
  capacity: string;
  graduationsPerMl?: string;
};

export function convertSolution(input: ConversionInput) {
  const toNumber = (value: string) => /^\d+(?:[.,]\d+)?$/.test(value.trim()) ? Number(value.trim().replace(',', '.')) : NaN;
  const amountMg = toNumber(input.mass);
  const volumeMl = toNumber(input.volume);
  const target = toNumber(input.target);
  const capacityMl = toNumber(input.capacity);
  const graduations = input.graduationsPerMl?.trim();
  const marksPerMl = graduations ? toNumber(graduations) : null;
  if (![amountMg, volumeMl, target, capacityMl].every(n => Number.isFinite(n) && n > 0)) return null;
  if (marksPerMl !== null && (!Number.isFinite(marksPerMl) || marksPerMl <= 0)) return null;
  const targetMg = input.unit === 'mcg' ? target / 1000 : target;
  const concentration = amountMg / volumeMl;
  const measuredMl = targetMg / concentration;
  if (![targetMg, concentration, measuredMl].every(n => Number.isFinite(n) && n > 0)) return null;
  const portionCount = Math.floor(amountMg / targetMg + Number.EPSILON);
  const marks = marksPerMl === null ? null : measuredMl * marksPerMl;
  if (!Number.isSafeInteger(portionCount) || (marks !== null && !Number.isFinite(marks))) return null;
  return {
    concentration, measuredMl, portionCount, marks,
    exceedsAvailable: targetMg > amountMg,
    exceedsCapacity: measuredMl > capacityMl
  };
}
