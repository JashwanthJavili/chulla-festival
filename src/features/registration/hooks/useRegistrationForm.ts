import { useRef, useState, type FormEvent } from 'react';
import { AppError, getErrorMessage } from '@/domain/errors';
import type { RegistrationErrors, RegistrationInput } from '@/types/registration.types';
import { normalizeRegistrationInput, validateRegistrationInput } from '@/utils/validationUtils';
import { splitIngredients } from '../components/IngredientsInput';

const EMPTY: RegistrationInput = { devoteeName: '', contactNumber: '', prasadamItem: '', additionalIngredients: [] };
const FIELD_ORDER = ['devoteeName', 'contactNumber', 'prasadamItem', 'additionalIngredients', 'slotNumber'] as const;

interface Options<T> {
  idPrefix: string;
  initialValues?: RegistrationInput;
  /** Checks for fields the caller manages itself. */
  validateExtra?: () => RegistrationErrors;
  submit: (input: RegistrationInput) => Promise<T>;
  onSuccess: (result: T) => void;
}

/** State, validation and submission shared by the public form and the admin edit form. */
export function useRegistrationForm<T>({ idPrefix, initialValues = EMPTY, validateExtra, submit, onSuccess }: Options<T>) {
  const [values, setValues] = useState(initialValues);
  const [ingredientDraft, setIngredientDraft] = useState('');
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // State updates are asynchronous; the ref also blocks a second click in the same frame.
  const inFlight = useRef(false);

  function setField<K extends keyof RegistrationInput>(field: K, value: RegistrationInput[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  const clearError = (field: keyof RegistrationErrors) => setErrors((current) => ({ ...current, [field]: undefined }));

  const input = normalizeRegistrationInput({
    ...values,
    additionalIngredients: [...values.additionalIngredients, ...splitIngredients(ingredientDraft)],
  });
  const problems = validateRegistrationInput(input);
  const isValid = Object.keys(problems).length === 0;

  /** On leaving a box: point out a mistake, but never nag about one that is still empty. */
  function checkField(field: keyof RegistrationInput) {
    if (input[field].length > 0 && problems[field]) setErrors((current) => ({ ...current, [field]: problems[field] }));
  }

  function showErrors(next: RegistrationErrors) {
    setErrors(next);
    const first = FIELD_ORDER.find((field) => next[field]);
    if (first) document.getElementById(`${idPrefix}-${first}`)?.focus();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;

    setSubmitError(null);
    const found = { ...problems, ...validateExtra?.() };
    showErrors(found);
    if (Object.keys(found).length > 0) return;

    inFlight.current = true;
    setSubmitting(true);
    try {
      onSuccess(await submit(input));
    } catch (cause) {
      // A problem with one field is shown at that field only, and goes away when it is corrected.
      const fieldErrors = cause instanceof AppError ? cause.fieldErrors : {};
      showErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setSubmitError(getErrorMessage(cause));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return { idPrefix, values, setField, ingredientDraft, setIngredientDraft, errors, clearError, checkField, isValid, submitError, submitting, handleSubmit };
}
