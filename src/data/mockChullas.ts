import { TOTAL_CHULLAS } from '@/constants/shiftConfig';
import type { Chulla } from '@/types/chulla.types';
import type { Registration } from '@/types/registration.types';
import { shiftNumberForChulla, toChullaCode, toShiftId } from '@/utils/chullaUtils';

export function createMockChullas(registrations: Registration[], createdAt: Date): Chulla[] {
  const byChulla = new Map(registrations.map((registration) => [registration.chullaNumber, registration]));
  return Array.from({ length: TOTAL_CHULLAS }, (_, index) => {
    const chullaNumber = index + 1;
    const shiftNumber = shiftNumberForChulla(chullaNumber);
    const registration = byChulla.get(chullaNumber);
    return {
      chullaNumber,
      chullaCode: toChullaCode(chullaNumber),
      shiftId: toShiftId(shiftNumber),
      shiftNumber,
      status: registration ? 'registered' : 'available',
      registrationId: registration?.id ?? null,
      createdAt,
      updatedAt: registration?.createdAt ?? createdAt,
    };
  });
}
