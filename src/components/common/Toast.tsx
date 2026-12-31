import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { CircleCheck } from 'lucide-react';

const ToastContext = createContext<(message: string) => void>(() => undefined);
export const useToast = () => useContext(ToastContext);

/** Short confirmation messages. Errors are shown next to the action that failed instead. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const show = useCallback((message: string) => setToast({ message }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 lg:bottom-6 flex justify-center">
        {toast && (
          <p className="flex items-center gap-2.5 rounded-xl bg-maroon-deep px-5 py-3 font-medium text-white shadow-raised">
            <CircleCheck size={20} className="shrink-0 text-gold-light" aria-hidden />
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext>
  );
}
