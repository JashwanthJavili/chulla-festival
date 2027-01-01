import type { Cell, Column } from 'write-excel-file/browser';
import type { Registration } from '@/types/registration.types';
import { padChullaNumber } from './chullaUtils';
import { formatTimeRange } from './dateUtils';

const header = (value: string): Cell => ({
  value,
  fontWeight: 'bold',
  textColor: '#FFFFFF',
  backgroundColor: '#6E1423',
  height: 22,
  alignVertical: 'center',
});

/** Excel has no time zones, so store the local wall-clock time as if it were UTC. */
const toExcelDate = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000);

export const EXPORT_COLUMNS: Column<Registration>[] = [
  { header: header('Chulla Number'), width: 16, value: (r) => padChullaNumber(r.chullaNumber) },
  { header: header('Devotee Name'), width: 26, value: (r) => r.devoteeName },
  { header: header('Contact Number'), width: 18, value: (r) => r.contactNumber },
  { header: header('Prasadam Item'), width: 24, value: (r) => r.prasadamItem },
  {
    header: header('Additional Ingredients'),
    width: 40,
    cell: (r) => ({ value: r.additionalIngredients.join(', '), type: String, wrap: true }),
  },
  { header: header('Slot'), width: 22, value: (r) => formatTimeRange(r.slotTiming) },
  {
    header: header('Registration Date'),
    width: 24,
    cell: (r) => ({ value: toExcelDate(r.createdAt), type: Date, format: 'dd mmm yyyy, hh:mm AM/PM', align: 'left' }),
  },
  { header: header('Attendance'), width: 14, value: (r) => (r.attendedAt ? 'Came' : 'Not yet') },
];

/** Downloads the registrations as an .xlsx file, in Chulla order. */
export async function exportRegistrationsToExcel(registrations: Registration[]): Promise<void> {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const rows = [...registrations].sort((a, b) => a.chullaNumber - b.chullaNumber);
  const today = toExcelDate(new Date()).toISOString().slice(0, 10);
  await writeExcelFile(rows, { columns: EXPORT_COLUMNS, sheet: 'Registrations', stickyRowsCount: 1 }).toFile(
    `chulla-registrations-${today}.xlsx`,
  );
}
