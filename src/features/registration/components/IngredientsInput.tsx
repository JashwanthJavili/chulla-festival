import { useState, type KeyboardEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { FloatingInput } from '@/components/common/FloatingInput';
import { FIELD_LIMITS } from '@/constants/appConstants';

interface IngredientsInputProps {
  id: string;
  value: string[];
  onChange: (value: string[]) => void;
  /** Text typed but not yet added, so the form can include it on submit. */
  draft: string;
  onDraftChange: (draft: string) => void;
  onBlur?: () => void;
  error?: string;
}

export const splitIngredients = (text: string) => text.split(/[,\n]/).map((item) => item.trim()).filter(Boolean);

export function IngredientsInput({ id, value, onChange, draft, onDraftChange, onBlur, error }: IngredientsInputProps) {
  const [announcement, setAnnouncement] = useState('');

  function add() {
    const known = new Set(value.map((item) => item.toLowerCase()));
    const added = splitIngredients(draft).filter((item) => !known.has(item.toLowerCase()) && known.add(item.toLowerCase()));
    if (added.length) {
      onChange([...value, ...added]);
      setAnnouncement(`Added ${added.join(', ')}`);
    }
    onDraftChange('');
    document.getElementById(id)?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === ',' || (event.key === 'Enter' && draft.trim())) {
      event.preventDefault();
      add();
    }
  }

  function remove(item: string) {
    onChange(value.filter((other) => other !== item));
    setAnnouncement(`Removed ${item}`);
    document.getElementById(id)?.focus();
  }

  return (
    <div>
      <FloatingInput
        id={id}
        label="Additional ingredients"
        labelVisible={value.length > 0}
        value={draft}
        onChange={(event) => onDraftChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={onBlur}
        maxLength={FIELD_LIMITS.ingredient * 5}
        placeholder={value.length > 0 ? 'Enter another ingredient' : 'Extra ingredients (optional)'}
        autoComplete="off"
        enterKeyHint="done"
        error={error}
        action={
          <button type="button" onClick={add} className="absolute inset-y-1.5 right-1.5 flex items-center gap-1 rounded-md bg-cream px-3 text-[0.95rem] font-semibold text-maroon transition-colors hover:bg-maroon hover:text-white">
            <Plus size={16} aria-hidden />
            Add
          </button>
        }
      />
      {value.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {value.map((item) => (
            <li key={item} className="flex max-w-full items-center rounded-full bg-cream pl-3.5">
              <span className="truncate">{item}</span>
              <button type="button" onClick={() => remove(item)} aria-label={`Remove ${item}`} className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:text-danger">
                <X size={16} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <span role="status" className="sr-only">{announcement}</span>
    </div>
  );
}
