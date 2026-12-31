import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { ProgressBar } from '@/components/common/ProgressBar';
import { useToast } from '@/components/common/Toast';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { useLiveData } from '@/hooks/useLiveData';
import { deleteShift, getShiftStatistics } from '@/services/shiftService';
import type { ShiftStatistics } from '@/types/shift.types';
import { formatTimeRange } from '@/utils/dateUtils';
import { SlotDialog } from './SlotDialog';

type Dialog = { action: 'add' } | { action: 'edit' | 'remove'; slot: ShiftStatistics };

export function SlotsPage() {
  const showToast = useToast();
  const { data: slots, error, reload } = useLiveData(getShiftStatistics);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  return (
    <>
      <AdminHeader
        title="Slots"
        actions={
          <Button onClick={() => setDialog({ action: 'add' })} disabled={!slots}>
            <Plus size={18} aria-hidden />
            Add slot
          </Button>
        }
      />
      {!slots ? (
        <div className="card">{error ? <ErrorState message={error} onRetry={reload} /> : <LoadingPanel />}</div>
      ) : slots.length === 0 ? (
        <div className="card"><EmptyState title="No slots yet">Add a slot so that devotees can register.</EmptyState></div>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {slots.map((slot) => {
            const time = formatTimeRange(slot);
            return (
              <li key={slot.shiftId} className="card p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-xl text-maroon sm:text-2xl">{time}</h2>
                  <div className="-mt-1.5 -mr-2 flex">
                    <button type="button" aria-label={`Edit ${time}`} title="Edit" onClick={() => setDialog({ action: 'edit', slot })} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-cream hover:text-maroon">
                      <Pencil size={19} aria-hidden />
                    </button>
                    {slot.registered === 0 && (
                      <button type="button" aria-label={`Remove ${time}`} title="Remove" onClick={() => setDialog({ action: 'remove', slot })} className="grid size-11 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger">
                        <Trash2 size={19} aria-hidden />
                      </button>
                    )}
                  </div>
                </div>
                <div className="mt-2 mb-3 flex justify-between gap-4 text-lg">
                  <p><b>{slot.registered}</b> of {slot.capacity} registered</p>
                  <p className={`font-semibold ${slot.available > 0 ? 'text-success' : 'text-danger'}`}>{slot.available > 0 ? `${slot.available} left` : 'Full'}</p>
                </div>
                <ProgressBar value={slot.occupancyPercentage} label={`${time} registered`} />
              </li>
            );
          })}
        </ul>
      )}

      {dialog?.action === 'add' && <SlotDialog previousEnd={slots?.at(-1)?.endTime} onClose={close} />}
      {dialog?.action === 'edit' && <SlotDialog slot={dialog.slot} onClose={close} />}
      {dialog?.action === 'remove' && (
        <ConfirmDialog
          title="Remove slot?"
          confirmLabel="Remove slot"
          cancelLabel="Keep"
          onClose={close}
          onConfirm={async () => {
            await deleteShift(dialog.slot.shiftNumber);
            showToast('Slot removed.');
          }}
        >
          <p>Devotees will no longer be able to choose <b>{formatTimeRange(dialog.slot)}</b>.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
