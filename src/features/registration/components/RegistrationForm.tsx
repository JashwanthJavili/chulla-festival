import { useEffect, useState } from 'react';
import { Alert } from '@/components/common/Alert';
import { Button } from '@/components/common/Button';
import { AppError } from '@/domain/errors';
import { newRegistrationId, prepareRequests, registerDevotee } from '@/services/festivalActions';
import type { Ticket } from '@/types/registration.types';
import type { SlotStatistics } from '@/types/slot.types';
import { useRegistrationForm } from '../hooks/useRegistrationForm';
import { RegistrationFields } from './RegistrationFields';
import { SlotPicker } from './SlotPicker';

interface RegistrationFormProps {
  slots: SlotStatistics[];
  onRegistered: (ticket: Ticket) => void;
}

export function RegistrationForm({ slots, onRegistered }: RegistrationFormProps) {
  const [chosen, setChosen] = useState<number | null>(null);
  // Kept for as long as the form is open, so pressing Submit again after a lost connection is safe.
  const [registrationId] = useState(newRegistrationId);
  useEffect(prepareRequests, []);

  // Filled slots disappear. The chosen one stays until submission, which then explains what happened.
  const visibleSlots = slots.filter((slot) => slot.status === 'available' || slot.slotNumber === chosen);

  const form = useRegistrationForm({
    idPrefix: 'register',
    validateExtra: () => (chosen === null ? { slotNumber: 'Please select a slot.' } : {}),
    submit: async (input) => {
      try {
        return await registerDevotee(registrationId, chosen!, input);
      } catch (cause) {
        if (cause instanceof AppError && cause.code === 'slot_full') setChosen(null);
        throw cause;
      }
    },
    onSuccess: onRegistered,
  });

  const canSubmit = form.isValid && chosen !== null;

  return (
    <form noValidate onSubmit={form.handleSubmit} className="card space-y-7 p-5 pt-7 sm:p-8">
      <RegistrationFields form={form} />
      <SlotPicker
        id="register-slotNumber"
        slots={visibleSlots}
        value={chosen}
        onChange={(slotNumber) => {
          setChosen(slotNumber);
          form.clearError('slotNumber');
        }}
        error={form.errors.slotNumber}
      />
      {form.submitError && !form.errors.slotNumber && !form.errors.contactNumber && <Alert>{form.submitError}</Alert>}
      <Button type="submit" size="lg" loading={form.submitting} disabled={!canSubmit} className={`w-full ${canSubmit ? '' : 'disabled:bg-[#cf9fa6] disabled:opacity-100'}`}>
        {form.submitting ? 'Submitting…' : 'Submit Registration'}
      </Button>
    </form>
  );
}
