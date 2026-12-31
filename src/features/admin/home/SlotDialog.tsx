import { useState, type FormEvent } from 'react';
import { Alert } from '@/components/common/Alert';
import { Button } from '@/components/common/Button';
import { Dropdown } from '@/components/common/Dropdown';
import { Field, Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import { CHULLAS_PER_SHIFT, MAX_SHIFT_CAPACITY } from '@/constants/shiftConfig';
import { getErrorMessage } from '@/services/errors';
import { createShift, updateShift } from '@/services/shiftService';
import type { ShiftStatistics } from '@/types/shift.types';
import { addMinutes, formatClockTime } from '@/utils/dateUtils';

const FORM_ID = 'slot-form';
const QUARTER_HOURS = Array.from({ length: 96 }, (_, index) => addMinutes('00:00', index * 15));

/** Every quarter of an hour, plus the time already saved if it falls between two. */
const timeOptions = (current: string, after = '') =>
  [...new Set([...QUARTER_HOURS.filter((time) => time > after), current])].sort().map((time) => ({ value: time, label: formatClockTime(time) }));

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

interface SlotDialogProps {
  /** Omit to add a new slot. */
  slot?: ShiftStatistics;
  /** End of the last slot, used to suggest the next one. */
  previousEnd?: string;
  onClose: () => void;
}

export function SlotDialog({ slot, previousEnd = '08:00', onClose }: SlotDialogProps) {
  const showToast = useToast();
  const [startTime, setStartTime] = useState(slot?.startTime ?? previousEnd);
  const [endTime, setEndTime] = useState(slot?.endTime ?? addMinutes(previousEnd, 30));
  const [capacity, setCapacity] = useState(String(slot?.capacity ?? CHULLAS_PER_SHIFT));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const timeLocked = Boolean(slot && slot.registered > 0);

  /** Moving the start keeps the length of the slot. */
  function changeStart(start: string) {
    setEndTime(addMinutes(start, Math.max(15, toMinutes(endTime) - toMinutes(startTime))));
    setStartTime(start);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const input = { startTime, endTime, capacity: capacity.trim() ? Number(capacity) : Number.NaN };
    try {
      await (slot ? updateShift(slot.shiftNumber, timeLocked ? { capacity: input.capacity } : input) : createShift(input));
      showToast(slot ? 'Slot saved.' : 'Slot added.');
      onClose();
    } catch (cause) {
      setError(getErrorMessage(cause));
      setBusy(false);
    }
  }

  return (
    <Modal
      title={slot ? 'Edit slot' : 'Add slot'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form={FORM_ID} loading={busy}>{slot ? 'Save' : 'Add slot'}</Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <Field id="slot-start" label="Start time" required>
            <Dropdown id="slot-start" disabled={timeLocked} value={startTime} options={timeOptions(startTime)} onChange={changeStart} />
          </Field>
          <Field id="slot-end" label="End time" required>
            <Dropdown id="slot-end" disabled={timeLocked} value={endTime} options={timeOptions(endTime, startTime)} onChange={setEndTime} />
          </Field>
        </div>
        {timeLocked && <p className="-mt-2 text-sm text-muted">The time is fixed because devotees have already registered for it.</p>}
        <Input
          id="slot-capacity"
          label="Number of Chullas"
          type="number"
          inputMode="numeric"
          required
          min={slot ? slot.registered : 1}
          max={MAX_SHIFT_CAPACITY}
          value={capacity}
          onChange={(event) => setCapacity(event.target.value)}
        />
        {error && <Alert>{error}</Alert>}
      </form>
    </Modal>
  );
}
