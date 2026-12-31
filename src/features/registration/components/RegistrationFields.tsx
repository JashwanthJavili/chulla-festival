import { FloatingInput } from '@/components/common/FloatingInput';
import { limitContactNumber } from '@/utils/validationUtils';
import type { useRegistrationForm } from '../hooks/useRegistrationForm';
import { IngredientsInput } from './IngredientsInput';

/** The four devotee fields, used for registering and for editing. */
export function RegistrationFields({ form }: { form: ReturnType<typeof useRegistrationForm> }) {
  const { idPrefix, values, setField, errors } = form;
  return (
    <div className="grid items-start gap-5 sm:grid-cols-2">
      <FloatingInput
        id={`${idPrefix}-devoteeName`}
        label="Name"
        required
        placeholder="Enter your name"
        autoComplete="name"
        value={values.devoteeName}
        onChange={(event) => setField('devoteeName', event.target.value)}
        onBlur={() => form.checkField('devoteeName')}
        error={errors.devoteeName}
      />
      <FloatingInput
        id={`${idPrefix}-contactNumber`}
        label="Mobile number"
        required
        type="tel"
        inputMode="numeric"
        autoComplete="tel"
        placeholder="Enter your mobile number"
        value={values.contactNumber}
        onChange={(event) => setField('contactNumber', limitContactNumber(event.target.value))}
        onBlur={() => form.checkField('contactNumber')}
        error={errors.contactNumber}
      />
      <FloatingInput
        id={`${idPrefix}-prasadamItem`}
        label="Prasadam item"
        required
        placeholder="Enter your prasadam item"
        value={values.prasadamItem}
        onChange={(event) => setField('prasadamItem', event.target.value)}
        onBlur={() => form.checkField('prasadamItem')}
        error={errors.prasadamItem}
      />
      <IngredientsInput
        id={`${idPrefix}-additionalIngredients`}
        value={values.additionalIngredients}
        onChange={(value) => setField('additionalIngredients', value)}
        draft={form.ingredientDraft}
        onDraftChange={form.setIngredientDraft}
        onBlur={() => form.checkField('additionalIngredients')}
        error={errors.additionalIngredients}
      />
    </div>
  );
}
