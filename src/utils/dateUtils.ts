const dateFormat = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

export const formatDate = (date: Date) => dateFormat.format(date);
export const formatTime = (date: Date) => timeFormat.format(date);
export const formatDateTime = (date: Date) => `${dateFormat.format(date)}, ${timeFormat.format(date)}`;

/** `08:30` → `8:30 AM` */
export function formatClockTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** Shorter form for tight spaces: `8:00 – 8:30 AM` */
export function formatCompactTimeRange({ startTime, endTime }: { startTime: string; endTime: string }): string {
  const [start, end] = [formatClockTime(startTime), formatClockTime(endTime)];
  return `${start.slice(-2) === end.slice(-2) ? start.slice(0, -3) : start} – ${end}`;
}

export const formatTimeRange = ({ startTime, endTime }: { startTime: string; endTime: string }) =>
  `${formatClockTime(startTime)} – ${formatClockTime(endTime)}`;

/** `10:00` plus 30 → `10:30`, never past the end of the day. */
export function addMinutes(time: string, minutes: number): string {
  const [hours, mins] = time.split(':').map(Number);
  const total = Math.min(hours * 60 + mins + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}
