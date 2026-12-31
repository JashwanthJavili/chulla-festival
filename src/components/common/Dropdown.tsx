import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export interface DropdownOption {
  value: string;
  label: string;
  /** Options that share a group sit together under this heading. */
  group?: string;
}

interface DropdownProps {
  id?: string;
  /** Needed only when no visible `<label>` points at `id`. */
  label?: string;
  value: string;
  options: DropdownOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  onChange: (value: string) => void;
}

const GAP = 6;
const EDGE = 8;
const MAX_HEIGHT = 304;

/** A list that opens under its button and looks the same on every device, unlike the native select. */
export function Dropdown({ id, label, value, options, placeholder = 'Choose', disabled, className = '', onChange }: DropdownProps) {
  const listId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const selected = options.findIndex((option) => option.value === value);

  // The popover sits above everything, so neither a card nor a dialog can cut it off.
  useLayoutEffect(() => {
    if (!open || !button.current || !list.current) return;
    const menu = list.current;
    menu.showPopover?.();
    const box = button.current.getBoundingClientRect();
    menu.style.minWidth = `${box.width}px`;
    const below = window.innerHeight - box.bottom - GAP - EDGE;
    const above = box.top - GAP - EDGE;
    const wanted = Math.min(menu.scrollHeight + 2, MAX_HEIGHT);
    const upwards = below < wanted && above > below;
    const height = Math.min(wanted, upwards ? above : below);
    menu.style.maxHeight = `${height}px`;
    menu.style.top = `${upwards ? box.top - GAP - height : box.bottom + GAP}px`;
    menu.style.left = `${Math.max(EDGE, Math.min(box.left, window.innerWidth - menu.offsetWidth - EDGE))}px`;
  }, [open]);

  useLayoutEffect(() => {
    const menu = list.current;
    const option = menu?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (!open || !menu || !option) return;
    const top = option.offsetTop;
    if (top < menu.scrollTop) menu.scrollTop = active === 0 ? 0 : top;
    else if (top + option.offsetHeight > menu.scrollTop + menu.clientHeight) menu.scrollTop = top + option.offsetHeight - menu.clientHeight + 6;
  }, [open, active]);

  useEffect(() => {
    if (!open) return;
    const inside = (target: EventTarget | null) => target instanceof Node && (button.current?.contains(target) || list.current?.contains(target));
    const closeOutside = (event: Event) => {
      if (!inside(event.target)) setOpen(false);
    };
    const close = () => setOpen(false);
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('scroll', closeOutside, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('scroll', closeOutside, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  function show() {
    setActive(Math.max(0, selected));
    setOpen(true);
    button.current?.focus();
  }

  function choose(index: number) {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
  }

  function findTyped(key: string) {
    const now = Date.now();
    typed.current = { text: (now - typed.current.at < 800 ? typed.current.text : '') + key.toLowerCase(), at: now };
    return options.findIndex((option) => option.label.toLowerCase().startsWith(typed.current.text));
  }

  function handleKeyDown(event: KeyboardEvent) {
    const { key } = event;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) {
        event.preventDefault();
        show();
      }
      return;
    }
    if (key === 'Tab') return setOpen(false);
    // Also keeps Escape from closing a dialog around the dropdown.
    event.preventDefault();
    if (key === 'Escape') setOpen(false);
    else if (key === 'Enter' || key === ' ') choose(active);
    else if (key === 'ArrowDown') setActive(Math.min(active + 1, options.length - 1));
    else if (key === 'ArrowUp') setActive(Math.max(active - 1, 0));
    else if (key === 'Home') setActive(0);
    else if (key === 'End') setActive(options.length - 1);
    else if (key.length === 1) {
      const match = findTyped(key);
      if (match >= 0) setActive(match);
    }
  }

  return (
    <div className={className}>
      <button
        ref={button}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={handleKeyDown}
        className="control flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed"
      >
        <span className={`truncate ${selected < 0 ? 'text-[#8b776b]' : ''}`}>{options[selected]?.label ?? placeholder}</span>
        <ChevronDown size={18} className={`shrink-0 text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <div
          ref={list}
          id={listId}
          popover="manual"
          role="listbox"
          aria-label={label ?? placeholder}
          className="dropdown-list fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface p-1.5 text-ink shadow-raised"
        >
          {options.map((option, index) => (
            <div key={option.value} role="presentation">
              {option.group && option.group !== options[index - 1]?.group && (
                <p role="presentation" className="px-3 pt-3 pb-1 text-sm font-semibold text-muted">{option.group}</p>
              )}
              <div
                id={`${listId}-${index}`}
                data-index={index}
                role="option"
                aria-selected={index === selected}
                // Keeps the focus on the button, where the keyboard is handled.
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => index !== active && setActive(index)}
                onClick={() => choose(index)}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-5 rounded-lg px-3 whitespace-nowrap ${index === active ? 'bg-cream' : ''} ${index === selected ? 'font-semibold text-maroon' : ''}`}
              >
                {option.label}
                {index === selected && <Check size={18} className="shrink-0" aria-hidden />}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
