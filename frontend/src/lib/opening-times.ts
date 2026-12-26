import { openingTimes, type OpeningTime } from '@/content/business';

const minutes = (time: string) => {
  const [hour, minute] = time.split(':').map(Number) as [number, number];
  return hour * 60 + minute;
};

/** "20:30" becomes "8:30 pm". */
export function clock(time: string): string {
  const total = minutes(time);
  const hour = Math.floor(total / 60);
  const rest = total % 60;
  return `${hour % 12 || 12}${rest ? `:${String(rest).padStart(2, '0')}` : ''} ${hour < 12 ? 'am' : 'pm'}`;
}

/** Whether the business is open at a moment, wherever in the world the visitor is. India has one clock all year. */
export function openNow(now: Date, times: OpeningTime[] = openingTimes): { today: number; text: string } {
  const india = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const today = india.getUTCDay();
  const time = india.getUTCHours() * 60 + india.getUTCMinutes();
  const { opens, closes } = times[today]!;
  if (time < minutes(opens)) return { today, text: `Closed now. Opens today at ${clock(opens)}` };
  if (time < minutes(closes)) return { today, text: `Open now, until ${clock(closes)}` };
  const tomorrow = times[(today + 1) % 7]!;
  return { today, text: `Closed now. Opens tomorrow at ${clock(tomorrow.opens)}` };
}
