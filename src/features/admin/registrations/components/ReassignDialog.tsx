import { useState } from 'react';
import { Alert } from '@/components/common/Alert';
import { Button } from '@/components/common/Button';
import { Dropdown } from '@/components/common/Dropdown';
import { ErrorState } from '@/components/common/EmptyState';
import { Field } from '@/components/common/Input';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import { useLiveData } from '@/hooks/useLiveData';
import { getErrorMessage } from '@/domain/errors';
import { moveRegistration } from '@/services/festivalActions';
import { getFreeChullas } from '@/services/festivalData';
import type { Registration } from '@/types/registration.types';
import { padChullaNumber } from '@/utils/chullaUtils';
import { formatTimeRange } from '@/utils/dateUtils';

export function ReassignDialog({ registration, onClose }: { registration: Registration; onClose: () => void }) {
  const showToast = useToast();
  const { data: options, error: loadError, reload } = useLiveData(getFreeChullas);
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reassign() {
    setBusy(true);
    setError(null);
    try {
      await moveRegistration(registration.id, Number(selected));
      showToast(`${registration.devoteeName} moved to Chulla ${padChullaNumber(Number(selected))}.`);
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
          {formatTimeRange(registration.slotTiming)}. That Chulla becomes free after the move.
        </p>
        {!options ? (
          loadError ? <ErrorState message={loadError} onRetry={reload} /> : <LoadingPanel />
        ) : options.every(({ numbers }) => numbers.length === 0) ? (
          <Alert>All Chullas are registered, so there is nowhere to move this devotee.</Alert>
        ) : (
          <Field id="new-chulla" label="New Chulla" required>
            <Dropdown
              id="new-chulla"
              placeholder="Choose an available Chulla"
              value={selected}
              onChange={setSelected}
              options={options.flatMap(({ slot, numbers }) =>
                numbers.map((number) => ({ value: String(number), label: padChullaNumber(number), group: formatTimeRange(slot) })),
              )}
            />
          </Field>
        )}
        {error && <Alert>{error}</Alert>}
      </div>
    </Modal>
  );
}
