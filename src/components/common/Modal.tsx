import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/** Slides up from the bottom on phones. Render it to open it. The native dialog supplies focus trapping and Escape to close. */
export function Modal({ title, onClose, children, footer }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => event.target === dialog.current && onClose()}
      className="modal m-auto w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-2xl bg-surface text-ink shadow-raised backdrop:bg-maroon-deep/45 max-sm:mb-0 max-sm:w-full max-sm:max-w-full max-sm:rounded-b-none"
    >
      <div className="flex max-h-[calc(100dvh-3rem)] flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-line bg-cream/60 py-3 pr-3 pl-5 sm:pl-6">
          <h2 id={titleId} className="text-xl text-maroon">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-10 place-items-center rounded-lg text-muted hover:text-maroon">
            <X size={20} aria-hidden />
          </button>
        </header>
        <div className="overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-3 border-t border-line px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] max-sm:*:flex-auto sm:px-6">{footer}</footer>}
      </div>
    </dialog>
  );
}
