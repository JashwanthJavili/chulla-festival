import { Alert } from '@/components/common/Alert';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/components/common/Toast';
import { RegistrationFields } from '@/features/registration/components/RegistrationFields';
import { useRegistrationForm } from '@/features/registration/hooks/useRegistrationForm';
import { updateRegistration } from '@/features/registration/services/registrationService';
import type { Registration } from '@/types/registration.types';

const FORM_ID = 'edit-registration';

export function EditRegistrationDialog({ registration, onClose }: { registration: Registration; onClose: () => void }) {
  const showToast = useToast();
  const { devoteeName, contactNumber, prasadamItem, additionalIngredients } = registration;
  const form = useRegistrationForm({
    idPrefix: 'edit',
    initialValues: { devoteeName, contactNumber, prasadamItem, additionalIngredients },
    submit: (input) => updateRegistration(registration.id, input),
    onSuccess: () => {
      showToast('Registration updated.');
      onClose();
    },
  });

  return (
    <Modal
      title="Edit registration"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form={FORM_ID} loading={form.submitting}>Save changes</Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={form.handleSubmit} className="space-y-5">
        <RegistrationFields form={form} />
        {form.submitError && <Alert>{form.submitError}</Alert>}
      </form>
    </Modal>
  );
}
