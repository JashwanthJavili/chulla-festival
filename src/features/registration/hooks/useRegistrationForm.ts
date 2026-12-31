import { useRef, useState, type FormEvent } from 'react';
import { AppError, getErrorMessage } from '@/services/errors';
import type { Registration, RegistrationErrors, RegistrationInput } from '@/types/registration.types';
import { normalizeRegistrationInput, validateRegistrationInput } from '@/utils/validationUtils';
import { splitIngredients } from '../components/IngredientsInput';

const EMPTY: RegistrationInput = { devoteeName: '', contactNumber: '', prasadamItem: '', additionalIngredients: [] };
const FIELD_ORDER = ['devoteeName', 'contactNumber', 'prasadamItem', 'additionalIngredients', 'shiftNumber'] as const;

interface Options {
  idPrefix: string;
  initialValues?: RegistrationInput;
  /** Checks for fields the caller manages itself. */
  validateExtra?: () => RegistrationErrors;
  submit: (input: RegistrationInput) => Promise<Registration>;
  onSuccess: (registration: Registration) => void;
}

/** State, validation and submission shared by the public form and the admin edit form. */
export function useRegistrationForm({ idPrefix, initialValues = EMPTY, validateExtra, submit, onSuccess }: Options) {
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
      if (cause instanceof AppError) showErrors(cause.fieldErrors);
      setSubmitError(getErrorMessage(cause));
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return { idPrefix, values, setField, ingredientDraft, setIngredientDraft, errors, clearError, checkField, isValid, submitError, submitting, handleSubmit };
}
