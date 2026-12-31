import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useToast } from '@/components/common/Toast';
import { clearAllRegistrations, fillEveryChulla, loadSampleData } from '@/services/demoDataService';

const ACTIONS = [
  { label: 'Load sample data', run: loadSampleData, effect: 'This replaces every registration and slot in this browser with sample data.' },
  { label: 'Fill all Chullas', run: fillEveryChulla, effect: 'This replaces every registration and slot in this browser with a fully booked sample.' },
  { label: 'Clear registrations', run: clearAllRegistrations, effect: 'This removes every registration in this browser. Your slots stay.' },
];

/** For testing only. Remove it, with demoDataService, once the database is connected. */
export function TestData() {
  const showToast = useToast();
  const [chosen, setChosen] = useState<(typeof ACTIONS)[number] | null>(null);

  return (
    <>
      <details className="group mt-8">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-muted hover:text-maroon [&::-webkit-details-marker]:hidden">
          Test data
          <ChevronDown size={18} className="transition-transform duration-200 group-open:rotate-180" aria-hidden />
        </summary>
        <div className="flex flex-wrap gap-3 pt-2">
          {ACTIONS.map((action) => (
            <Button key={action.label} variant="secondary" onClick={() => setChosen(action)}>{action.label}</Button>
          ))}
        </div>
      </details>
      {chosen && (
        <ConfirmDialog
          title={`${chosen.label}?`}
          confirmLabel={chosen.label}
          onClose={() => setChosen(null)}
          onConfirm={async () => {
            await chosen.run();
            showToast('Done.');
          }}
        >
          <p>{chosen.effect} It cannot be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
