import { useState } from 'react';
import { Alert } from '@/components/common/Alert';
import { Button } from '@/components/common/Button';
import { ErrorState } from '@/components/common/EmptyState';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import { reassignRegistration } from '@/features/registration/services/registrationService';
import { useLiveData } from '@/hooks/useLiveData';
import { getAvailableChullas } from '@/services/chullaService';
import { getErrorMessage } from '@/services/errors';
import { getAllShifts } from '@/services/shiftService';
import type { Registration } from '@/types/registration.types';
import { padChullaNumber } from '@/utils/chullaUtils';
import { formatTimeRange } from '@/utils/dateUtils';

const loadOptions = async () => {
  const [chullas, shifts] = await Promise.all([getAvailableChullas(), getAllShifts()]);
  return { chullas, shifts };
};

export function ReassignDialog({ registration, onClose }: { registration: Registration; onClose: () => void }) {
  const showToast = useToast();
  const { data: options, error: loadError, reload } = useLiveData(loadOptions);
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reassign() {
    setBusy(true);
    setError(null);
    try {
      const updated = await reassignRegistration(registration.id, Number(selected));
      showToast(`${updated.devoteeName} moved to Chulla ${updated.chullaCode}.`);
      onClose();
    } catch (cause) {
      setError(getErrorMessage(cause));
      setSelected('');
      setBusy(false);
    }
  }

  return (
    <Modal
      title="Change Chulla"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={reassign} loading={busy} disabled={!selected}>Change</Button>
        </>
      }
    >
      <div className="space-y-5">
        <p>
          <b>{registration.devoteeName}</b> currently has Chulla <b>{padChullaNumber(registration.chullaNumber)}</b> at{' '}
          {formatTimeRange(registration.shiftTiming)}. That Chulla becomes free after the move.
        </p>
        {!options ? (
          loadError ? <ErrorState message={loadError} onRetry={reload} /> : <LoadingPanel />
        ) : options.chullas.length === 0 ? (
          <Alert>All Chullas are registered, so there is nowhere to move this devotee.</Alert>
        ) : (
          <label className="block font-semibold">
            New Chulla
            <select className="control mt-1.5 font-normal" value={selected} onChange={(event) => setSelected(event.target.value)}>
              <option value="">Choose an available Chulla</option>
              {options.shifts.map((shift) => {
                const free = options.chullas.filter((chulla) => chulla.shiftNumber === shift.shiftNumber);
                return free.length > 0 && (
                  <optgroup key={shift.shiftNumber} label={formatTimeRange(shift)}>
                    {free.map(({ chullaNumber }) => <option key={chullaNumber} value={chullaNumber}>{padChullaNumber(chullaNumber)}</option>)}
                  </optgroup>
                );
              })}
            </select>
          </label>
        )}
        {error && <Alert>{error}</Alert>}
      </div>
    </Modal>
  );
}
