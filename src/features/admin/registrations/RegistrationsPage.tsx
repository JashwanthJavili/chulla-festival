import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Alert } from '@/components/common/Alert';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState, ErrorState } from '@/components/common/EmptyState';
import { LoadingPanel } from '@/components/common/LoadingSpinner';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import { AdminHeader } from '@/components/layout/AdminHeader';
import { REGISTRATIONS_PAGE_SIZE } from '@/constants/appConstants';
import { deleteRegistration, getRegistrations } from '@/features/registration/services/registrationService';
import { useLiveData } from '@/hooks/useLiveData';
import { getShiftAvailability } from '@/services/shiftService';
import type { Registration } from '@/types/registration.types';
import { exportRegistrationsToExcel } from '@/utils/exportUtils';
import { EditRegistrationDialog } from './components/EditRegistrationDialog';
import { Pagination } from './components/Pagination';
import { ReassignDialog } from './components/ReassignDialog';
import type { RegistrationAction } from './components/RegistrationActions';
import { RegistrationDetails } from './components/RegistrationDetails';
import { RegistrationFilterBar } from './components/RegistrationFilterBar';
import { RegistrationTable } from './components/RegistrationTable';
import { filterAndSort, hasFilters, NO_FILTERS, type SortKey, type SortState } from './registrationFilters';

const loadRegistrations = async () => {
  const [registrations, shifts] = await Promise.all([getRegistrations(), getShiftAvailability()]);
  return { registrations, shifts };
};

export function RegistrationsPage() {
  const showToast = useToast();
  const { data: loaded, error, reload } = useLiveData(loadRegistrations);
  const data = loaded?.registrations;
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState<SortState>({ key: 'chullaNumber', direction: 'asc' });
  const [requestedPage, setPage] = useState(1);
  const [dialog, setDialog] = useState<{ action: RegistrationAction; registration: Registration } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);

  const matches = useMemo(() => filterAndSort(data ?? [], filters, sort), [data, filters, sort]);
  // Deleting the last row of the last page must not leave an empty page behind.
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(matches.length / REGISTRATIONS_PAGE_SIZE)));
  const rows = matches.slice((page - 1) * REGISTRATIONS_PAGE_SIZE, page * REGISTRATIONS_PAGE_SIZE);
  const filtered = hasFilters(filters);
  const closeDialog = () => setDialog(null);

  const toggleSort = (key: SortKey) =>
    setSort((current) => ({ key, direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc' }));

  async function handleExport() {
    setExporting(true);
    setExportFailed(false);
    try {
      await exportRegistrationsToExcel(matches);
      showToast(`Exported ${matches.length} ${matches.length === 1 ? 'registration' : 'registrations'}.`);
    } catch {
      setExportFailed(true);
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <AdminHeader
        title="Registrations"
        description={data ? `${data.length} ${data.length === 1 ? 'devotee' : 'devotees'} registered` : undefined}
        actions={
          <Button onClick={handleExport} loading={exporting} disabled={matches.length === 0}>
            {!exporting && <Download size={18} aria-hidden />}
            {filtered ? `Export ${matches.length} to Excel` : 'Export to Excel'}
          </Button>
        }
      />
      {exportFailed && <div className="mb-5"><Alert>The Excel file could not be created. Please try again.</Alert></div>}

      <div className="card overflow-hidden">
        {!loaded || !data ? (
          error ? <ErrorState message={error} onRetry={reload} /> : <LoadingPanel label="Loading registrations…" />
        ) : data.length === 0 ? (
          <EmptyState title="No registrations yet">Devotees will appear here as soon as they register.</EmptyState>
        ) : (
          <>
            <RegistrationFilterBar shifts={loaded.shifts} filters={filters} onChange={(next) => { setFilters(next); setPage(1); }} />
            {rows.length === 0 ? (
              <EmptyState title="No matching registrations" action={<Button variant="secondary" onClick={() => setFilters(NO_FILTERS)}>Clear filters</Button>}>
                Try a different name, number or slot.
              </EmptyState>
            ) : (
              <>
                <RegistrationTable registrations={rows} sort={sort} onSort={toggleSort} onAction={(action, registration) => setDialog({ action, registration })} />
                <Pagination page={page} pageSize={REGISTRATIONS_PAGE_SIZE} total={matches.length} onChange={setPage} />
              </>
            )}
          </>
        )}
      </div>

      {dialog?.action === 'view' && (
        <Modal title="Registration details" onClose={closeDialog}><RegistrationDetails registration={dialog.registration} /></Modal>
      )}
      {dialog?.action === 'edit' && <EditRegistrationDialog registration={dialog.registration} onClose={closeDialog} />}
      {dialog?.action === 'reassign' && <ReassignDialog registration={dialog.registration} onClose={closeDialog} />}
      {dialog?.action === 'delete' && (
        <ConfirmDialog
          title="Delete registration?"
          confirmLabel="Delete registration"
          cancelLabel="Keep"
          onClose={closeDialog}
          onConfirm={async () => {
            await deleteRegistration(dialog.registration.id);
            showToast(`Chulla ${dialog.registration.chullaCode} is available again.`);
          }}
        >
          <p>
            <b>{dialog.registration.devoteeName}</b> will be removed and Chulla <b>{dialog.registration.chullaCode}</b> will
            become available for the next devotee. This cannot be undone.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
