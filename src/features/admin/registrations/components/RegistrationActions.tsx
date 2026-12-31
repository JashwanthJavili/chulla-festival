import { ArrowLeftRight, Eye, Pencil, Trash2 } from 'lucide-react';
import type { Registration } from '@/types/registration.types';

export type RegistrationAction = 'view' | 'edit' | 'reassign' | 'delete';

const ACTIONS = [
  { action: 'view', label: 'View', icon: Eye },
  { action: 'edit', label: 'Edit', icon: Pencil },
  { action: 'reassign', label: 'Change Chulla', icon: ArrowLeftRight },
  { action: 'delete', label: 'Delete', icon: Trash2 },
] as const;

interface RegistrationActionsProps {
  registration: Registration;
  onAction: (action: RegistrationAction, registration: Registration) => void;
}

export const RegistrationActions = ({ registration, onAction }: RegistrationActionsProps) => (
  <div className="flex">
    {ACTIONS.map(({ action, label, icon: Icon }) => (
      <button
        key={action}
        type="button"
        title={label}
        aria-label={`${label}: ${registration.devoteeName}`}
        onClick={() => onAction(action, registration)}
        className={`grid size-9 place-items-center rounded-lg text-muted transition-colors ${action === 'delete' ? 'hover:bg-danger-soft hover:text-danger' : 'hover:bg-cream hover:text-maroon'}`}
      >
        <Icon size={18} aria-hidden />
      </button>
    ))}
  </div>
);
