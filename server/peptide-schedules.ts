import type { Express, Request, Response } from 'express';
import type { Pool } from 'pg';
import { isCalendarDate, scheduleEvents, type SchedulePlan } from '../peptide-tools-logic.js';

type Options = {
  pool: Pool;
  requireUser: (req: Request, res: Response) => Promise<string | undefined>;
  parseMutation: (req: Request, res: Response) => Promise<boolean>;
};
const base = '/api/peptide-schedules';
const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const phonePattern = /^\+[1-9]\d{7,14}$/;
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function config() {
  const { WHATSAPP_API_VERSION, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_ACCESS_TOKEN,
    WHATSAPP_REMINDER_TEMPLATE, WHATSAPP_TEMPLATE_LANGUAGE } = process.env;
  if (!WHATSAPP_API_VERSION || !/^v\d+\.\d+$/.test(WHATSAPP_API_VERSION)
    || !WHATSAPP_PHONE_NUMBER_ID || !/^\d+$/.test(WHATSAPP_PHONE_NUMBER_ID)
    || !WHATSAPP_ACCESS_TOKEN || !WHATSAPP_REMINDER_TEMPLATE || !WHATSAPP_TEMPLATE_LANGUAGE) return null;
  return {
    url: 'https://graph.facebook.com/' + WHATSAPP_API_VERSION + '/' + WHATSAPP_PHONE_NUMBER_ID + '/messages',
    token: WHATSAPP_ACCESS_TOKEN, template: WHATSAPP_REMINDER_TEMPLATE, language: WHATSAPP_TEMPLATE_LANGUAGE
  };
}

function parsePlan(value: unknown): SchedulePlan | null {
  if (!value || typeof value !== 'object') return null;
  const { id, title, start, end, frequency, entries, whatsapp } = value as SchedulePlan;
  if (typeof id !== 'string' || !idPattern.test(id) || typeof title !== 'string'
    || !title.trim() || title.length > 100 || typeof start !== 'string' || typeof end !== 'string'
    || !isCalendarDate(start) || !isCalendarDate(end)
    || !['once', 'daily', 'weekly'].includes(frequency) || !Array.isArray(entries)
    || entries.length > 100 || !entries.every(id => Number.isSafeInteger(id) && id > 0)) return null;
  const plan: SchedulePlan = { id: id.toLowerCase(), title: title.trim(), start, end: frequency === 'once' ? start : end, frequency, entries };
  if (!scheduleEvents(plan).length) return null;
  if (whatsapp !== undefined) {
    if (!whatsapp || whatsapp.consent !== true || typeof whatsapp.phone !== 'string'
      || !phonePattern.test(whatsapp.phone) || typeof whatsapp.time !== 'string'
      || !timePattern.test(whatsapp.time) || typeof whatsapp.zone !== 'string' || whatsapp.zone.length > 100) return null;
    try {
      new Intl.DateTimeFormat('en', { timeZone: whatsapp.zone });
    } catch {
      return null;
    }
    plan.whatsapp = { phone: whatsapp.phone, time: whatsapp.time, zone: whatsapp.zone, consent: true };
  }
  return plan;
}

export function registerPeptideSchedules(app: Express, { pool, requireUser, parseMutation }: Options) {
  app.get(base, async (req, res) => {
    const user = await requireUser(req, res);
    if (!user) return;
    const result = await pool.query<{ plan: SchedulePlan }>(
      'SELECT plan FROM peptide_schedules WHERE user_id = $1 ORDER BY plan->>\'start\', id', [user]
    );
    res.set('Cache-Control', 'no-store').json({
      plans: result.rows.map(r => r.plan),
      whatsappAvailable: Boolean(config()),
      googleClientId: process.env.GOOGLE_CALENDAR_CLIENT_ID?.trim() || null
    });
  });

  app.post(base, async (req, res) => {
    const user = await requireUser(req, res);
    if (!user || !await parseMutation(req, res)) return;
    const input: unknown = req.body?.legacy;
    if (!Array.isArray(input) || input.length > 100) return res.status(400).json({ error: 'Invalid import' });
    const plans = input.map(parsePlan).filter((p): p is SchedulePlan => p !== null)
      .map(({ whatsapp: _whatsapp, ...plan }) => plan);
    if (plans.length !== input.length) return res.status(400).json({ error: 'Invalid legacy schedule' });
    await pool.query(`
      INSERT INTO peptide_schedules (user_id, id, plan)
      SELECT $1, (plan->>'id')::uuid, plan FROM jsonb_array_elements($2::jsonb) plan
      ON CONFLICT (user_id,id) DO NOTHING`, [user, JSON.stringify(plans)]);
    res.sendStatus(204);
  });

  app.put(base, async (req, res) => {
    const user = await requireUser(req, res);
    if (!user || !await parseMutation(req, res)) return;
    const plan = parsePlan(req.body);
    if (!plan) return res.status(400).json({ error: 'Invalid schedule' });
    if (plan.whatsapp && !config()) return res.status(503).json({ error: 'WhatsApp unavailable' });
    const db = await pool.connect();
    try {
      await db.query('BEGIN');
      await db.query(`
        INSERT INTO peptide_schedules(user_id,id,plan) VALUES ($1,$2,$3)
        ON CONFLICT(user_id,id) DO UPDATE SET plan=EXCLUDED.plan`, [user, plan.id, plan]);
      await db.query("DELETE FROM peptide_reminders WHERE user_id=$1 AND plan_id=$2 AND status='pending'", [user, plan.id]);
      if (plan.whatsapp) {
        const { phone, time, zone } = plan.whatsapp;
        const dates = scheduleEvents(plan).map(event => event.date);
        await db.query(`
          INSERT INTO peptide_reminders(user_id,plan_id,event_date,due_at,phone,status)
          SELECT $1,$2,day,(day+$4::time) AT TIME ZONE $5,$6,'pending'
          FROM unnest($3::date[]) AS days(day)
          WHERE (day+$4::time) AT TIME ZONE $5 > NOW()
          ON CONFLICT(user_id,plan_id,event_date) DO NOTHING`, [user, plan.id, dates, time, zone, phone]);
      }
      await db.query('COMMIT');
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    } finally {
      db.release();
    }
    res.json(plan);
  });

  app.delete(base, async (req, res) => {
    const user = await requireUser(req, res);
    if (!user || !await parseMutation(req, res)) return;
    if (typeof req.body?.id !== 'string' || !idPattern.test(req.body.id)) {
      return res.status(400).json({ error: 'Invalid schedule' });
    }
    await pool.query('DELETE FROM peptide_schedules WHERE user_id=$1 AND id=$2', [user, req.body.id]);
    res.sendStatus(204);
  });
}

export function startPeptideReminderWorker(pool: Pool): () => Promise<void> {
  const whatsapp = config();
  let active: Promise<void> | undefined;
  async function sendDue() {
    await pool.query(`UPDATE peptide_reminders SET status=CASE WHEN status='sending' THEN 'unknown' ELSE 'failed' END, phone=NULL
      WHERE (status='pending' AND due_at < NOW()-INTERVAL '2 hours')
         OR (status='sending' AND due_at < NOW()-INTERVAL '3 hours')`);
    const due = await pool.query<{ user_id: string; plan_id: string; day: string; phone: string }>(`
      WITH due AS (
        SELECT user_id,plan_id,event_date FROM peptide_reminders
        WHERE status='pending' AND due_at<=NOW() ORDER BY due_at LIMIT 10 FOR UPDATE SKIP LOCKED
      )
      UPDATE peptide_reminders r SET status='sending' FROM due
      WHERE (r.user_id,r.plan_id,r.event_date)=(due.user_id,due.plan_id,due.event_date)
      RETURNING r.user_id,r.plan_id,r.event_date::text AS day,r.phone`);
    await Promise.all(due.rows.map(async row => {
      let status = 'unknown';
      try {
        const response = await fetch(whatsapp!.url, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + whatsapp!.token, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messaging_product: 'whatsapp', to: row.phone.slice(1), type: 'template',
            template: { name: whatsapp!.template, language: { code: whatsapp!.language } }
          }),
          signal: AbortSignal.timeout(15_000)
        });
        // A timeout or uncertain upstream result cannot safely be retried.
        status = response.ok ? 'accepted' : response.status < 500 ? 'failed' : 'unknown';
      } catch {
        status = 'unknown';
      }
      await pool.query(`UPDATE peptide_reminders SET status=$4,phone=NULL
        WHERE user_id=$1 AND plan_id=$2 AND event_date=$3 AND status='sending'`, [row.user_id,row.plan_id,row.day,status]);
    }));
  }
  function tick() {
    if (!active) active = sendDue().catch(() => { console.error('[reminders] Could not process reminder queue'); })
      .finally(() => { active = undefined; });
  }
  const timer = whatsapp ? setInterval(tick, 30_000) : undefined;
  if (whatsapp) tick();
  return async () => {
    if (timer) clearInterval(timer);
    await active;
  };
}
