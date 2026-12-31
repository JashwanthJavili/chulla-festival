import type { RegistrationStatus } from '@/types/registration.types';

export const RegistrationClosed = ({ status }: { status: RegistrationStatus }) => (
  <div className="card px-6 py-12 text-center">
    <h3 className="font-display text-2xl text-maroon sm:text-3xl">Registration is closed</h3>
    <p className="mx-auto mt-3 max-w-md text-lg">
      {status.closedReason === 'full'
        ? 'All slots have been filled. Thank you for your overwhelming devotion.'
        : 'The Yatra team is not accepting registrations at the moment. Please check again later.'}
    </p>
  </div>
);
