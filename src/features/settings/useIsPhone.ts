import { useSyncExternalStore } from 'react';

// The same query as App.tsx's phone navigation.
const phoneQuery = '(max-width: 640px)';
function subscribe(update: () => void) {
  const query = window.matchMedia?.(phoneQuery);
  query?.addEventListener('change', update);
  return () => query?.removeEventListener('change', update);
}

export function useIsPhone() {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(phoneQuery).matches === true, () => false);
}
