import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/common/Alert';
import { Button } from '@/components/common/Button';
import { useToast } from '@/components/common/Toast';
import { ROUTES } from '@/constants/appConstants';
import type { getRegistrationStatus } from '@/features/registration/services/registrationService';
import { setRegistrationOpen } from '@/services/configService';
import { getErrorMessage } from '@/services/errors';

interface RegistrationStatusProps {
  /** Whether the team has switched registration on, even if every slot is full. */
  switchedOn: boolean;
  status: Awaited<ReturnType<typeof getRegistrationStatus>>;
}

export function RegistrationStatus({ switchedOn, status }: RegistrationStatusProps) {
  const showToast = useToast();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setSaving(true);
    setError(null);
    try {
      await setRegistrationOpen(!switchedOn);
      showToast(switchedOn ? 'Registration is paused.' : 'Registration is open.');
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-label="Registration" className="card mt-4 px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
        <div>
          <p className="flex items-center gap-2.5 text-lg font-semibold">
            <span className={`size-2.5 rounded-full ${status.isOpen ? 'bg-success' : 'bg-danger'}`} aria-hidden />
            {status.isOpen ? 'Registration is open' : status.closedReason === 'full' ? 'Closed: all slots taken' : 'Registration is paused'}
          </p>
          <Link to={ROUTES.register} className="text-maroon underline decoration-gold underline-offset-4">View registration page</Link>
        </div>
        <Button variant={switchedOn ? 'secondary' : 'primary'} loading={saving} onClick={toggle}>{switchedOn ? 'Pause' : 'Open registration'}</Button>
      </div>
      {error && <div className="mt-4"><Alert>{error}</Alert></div>}
    </section>
  );
}
