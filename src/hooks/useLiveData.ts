import { useCallback, useEffect, useRef, useState } from 'react';
import { database } from '@/services/database';
import { getErrorMessage } from '@/services/errors';

/**
 * Loads data and reloads it whenever the database changes.
 * `load` must keep the same identity between renders (a service function, or useCallback).
 */
export function useLiveData<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const result = await load();
      if (request !== latestRequest.current) return;
      setData(result);
      setError(null);
    } catch (cause) {
      if (request === latestRequest.current) setError(getErrorMessage(cause));
    }
  }, [load]);

  useEffect(() => {
    void reload();
    const unsubscribe = database.subscribe(() => void reload());
    return () => {
      unsubscribe();
      latestRequest.current++;
    };
  }, [reload]);

  return { data, error, reload };
}
