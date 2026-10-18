const IST_OFFSET_MS = 330 * 60 * 1000; // India has no daylight saving
const DAY_MS = 24 * 60 * 60 * 1000;

export const SLOT_STEP_MIN = 30;
export const MIN_LEAD_MIN = 120;
export const SEARCH_DAYS = 7;

export type WorkingHours = { dayOfWeek: number; startTime: string; endTime: string };
export type BusyRange = { start: Date; end: Date };

export function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

// Every free start time in the next 7 days, for a job of the given length
export function computeFreeSlots(opts: {
  hours: WorkingHours[];
  busy: BusyRange[];
  durationMin: number;
  now?: Date;
}): Date[] {
  const now = opts.now ?? new Date();
  const earliest = now.getTime() + MIN_LEAD_MIN * 60000;
  const slots: Date[] = [];

  for (let i = 0; i < SEARCH_DAYS; i++) {
    // Shift into Indian time so the date and weekday are the ones people see
    const ist = new Date(now.getTime() + i * DAY_MS + IST_OFFSET_MS);
    const dayOfWeek = ist.getUTCDay();
    const midnightUtc = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - IST_OFFSET_MS;

    for (const h of opts.hours.filter((x) => x.dayOfWeek === dayOfWeek)) {
      const open = toMinutes(h.startTime);
      const close = toMinutes(h.endTime);
      for (let t = open; t + opts.durationMin <= close; t += SLOT_STEP_MIN) {
        const start = midnightUtc + t * 60000;
        const end = start + opts.durationMin * 60000;
        if (start < earliest) continue;
        const clashes = opts.busy.some((b) => start < b.end.getTime() && end > b.start.getTime());
        if (!clashes) slots.push(new Date(start));
      }
    }
  }
  return slots.sort((a, b) => a.getTime() - b.getTime());
}