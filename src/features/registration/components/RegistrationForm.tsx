import { useState } from 'react';
import { Alert } from '@/components/common/Alert';
import { Button } from '@/components/common/Button';
import { AppError } from '@/services/errors';
import type { Registration } from '@/types/registration.types';
import type { ShiftStatistics } from '@/types/shift.types';
import { useRegistrationForm } from '../hooks/useRegistrationForm';
import { createRegistration, newRegistrationId } from '../services/registrationService';
import { RegistrationFields } from './RegistrationFields';
import { SlotPicker } from './SlotPicker';

interface RegistrationFormProps {
  shifts: ShiftStatistics[];
  onRegistered: (registration: Registration) => void;
}

export function RegistrationForm({ shifts, onRegistered }: RegistrationFormProps) {
  const [chosen, setChosen] = useState<number | null>(null);
  // Kept for as long as the form is open, so pressing Submit again after a lost connection is safe.
  const [registrationId] = useState(newRegistrationId);
  // Filled slots disappear. The chosen one stays until submission, which then explains what happened.
  const visibleShifts = shifts.filter((shift) => shift.status === 'available' || shift.shiftNumber === chosen);

  const form = useRegistrationForm({
    idPrefix: 'register',
    validateExtra: () => (chosen === null ? { shiftNumber: 'Please select a slot.' } : {}),
    submit: async (input) => {
      try {
        return await createRegistration(input, chosen!, registrationId);
      } catch (cause) {
        if (cause instanceof AppError && cause.code === 'shift_full') setChosen(null);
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
        id="register-shiftNumber"
        shifts={visibleShifts}
        value={chosen}
        onChange={(shiftNumber) => {
          setChosen(shiftNumber);
          form.clearError('shiftNumber');
        }}
        error={form.errors.shiftNumber}
      />
      {form.submitError && !form.errors.shiftNumber && !form.errors.contactNumber && <Alert>{form.submitError}</Alert>}
      <Button type="submit" size="lg" loading={form.submitting} disabled={!canSubmit} className={`w-full ${canSubmit ? '' : 'disabled:bg-[#cf9fa6] disabled:opacity-100'}`}>
        {form.submitting ? 'Submitting…' : 'Submit Registration'}
      </Button>
    </form>
  );
}
