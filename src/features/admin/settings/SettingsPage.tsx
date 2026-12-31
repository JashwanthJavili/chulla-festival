import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from '@/components/common/Alert';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ErrorState } from '@/components/common/EmptyState';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { useToast } from '@/components/common/Toast';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { ROUTES } from '@/constants/appConstants';
import { getRegistrationStatus } from '@/features/registration/services/registrationService';
import { useLiveData } from '@/hooks/useLiveData';
import { getFestivalConfig, setRegistrationOpen } from '@/services/configService';
import { clearAllRegistrations, fillEveryChulla, loadSampleData } from '@/services/demoDataService';
import { getErrorMessage } from '@/services/errors';

const loadSettings = async () => {
  const [config, status] = await Promise.all([getFestivalConfig(), getRegistrationStatus()]);
  return { config, status };
};

const DEMO_ACTIONS = [
  { label: 'Load sample data', run: loadSampleData, effect: 'This replaces every registration and slot in this browser with sample data.' },
  { label: 'Fill all Chullas', run: fillEveryChulla, effect: 'This replaces every registration and slot in this browser with a fully booked sample.' },
  { label: 'Clear registrations', run: clearAllRegistrations, effect: 'This removes every registration in this browser. Your slots stay.' },
];

export function SettingsPage() {
  const showToast = useToast();
  const { data, error, reload } = useLiveData(loadSettings);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [demoAction, setDemoAction] = useState<(typeof DEMO_ACTIONS)[number] | null>(null);

  async function toggleRegistration(open: boolean) {
    setSaving(true);
    setSaveError(null);
    try {
      await setRegistrationOpen(open);
      showToast(open ? 'Registration is open.' : 'Registration is closed.');
    } catch (cause) {
      setSaveError(getErrorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  if (!data)
    return (
      <>
        <AdminHeader title="Settings" />
        <div className="card">{error ? <ErrorState message={error} onRetry={reload} /> : <LoadingPanel />}</div>
      </>
    );

  const { config, status } = data;

  return (
    <>
      <AdminHeader title="Settings" />
      <div className="space-y-5">
        <section className="card p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl text-maroon">Registration</h2>
            <Badge tone={status.isOpen ? 'success' : 'danger'}>
              {status.isOpen ? 'Open' : status.closedReason === 'full' ? 'Closed: all slots taken' : 'Closed by admin'}
            </Badge>
          </div>
          <p className="mt-2 mb-5 text-muted">
            It closes by itself when every slot is full. You can also pause it at any time.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button variant={config.registrationOpen ? 'secondary' : 'primary'} loading={saving} onClick={() => toggleRegistration(!config.registrationOpen)}>
              {config.registrationOpen ? 'Pause registration' : 'Open registration'}
            </Button>
            <Link to={ROUTES.register} className="py-2 font-semibold text-maroon underline decoration-gold underline-offset-4">View registration page</Link>
          </div>
          {saveError && <div className="mt-4"><Alert>{saveError}</Alert></div>}
        </section>

        <section className="rounded-2xl border border-dashed border-line-strong p-6">
          <h2 className="text-2xl text-maroon">Test data</h2>
          <p className="mt-2 mb-5 text-muted">For testing only. Remove before the site goes live.</p>
          <div className="flex flex-wrap gap-3">
            {DEMO_ACTIONS.map((action) => (
              <Button key={action.label} variant="secondary" onClick={() => setDemoAction(action)}>{action.label}</Button>
            ))}
          </div>
        </section>
      </div>

      {demoAction && (
        <ConfirmDialog
          title={`${demoAction.label}?`}
          confirmLabel={demoAction.label}
          onClose={() => setDemoAction(null)}
          onConfirm={async () => {
            await demoAction.run();
            showToast('Done.');
          }}
        >
          <p>{demoAction.effect} It cannot be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
