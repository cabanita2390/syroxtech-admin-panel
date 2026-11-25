'use client';

import { useEffect, useState } from 'react';

/** Devuelve `value` después de `delay` ms sin cambios (búsquedas que consultan al API). */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
