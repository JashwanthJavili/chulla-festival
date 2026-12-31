import { createSampleSnapshot } from '@/data/mockSnapshot';
import type { Database } from './database.types';
import { createMockDatabase } from './mockDatabase';

/** Used directly only by the demo-data tools and tests. */
export const mockDatabase = createMockDatabase({
  seed: createSampleSnapshot,
  storage: typeof window === 'undefined' ? undefined : window.localStorage,
  latencyMs: typeof window === 'undefined' ? 0 : 250,
});

/** The single place to swap in a Firestore implementation. */
export const database: Database = mockDatabase;
