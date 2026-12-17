import { useEffect, useState } from 'react';
import { pwaLifecycle, PWALifecycleSnapshot } from '../services/pwaLifecycle';

export function usePWALifecycle() {
  const [snapshot, setSnapshot] = useState<PWALifecycleSnapshot>(() =>
    pwaLifecycle.getSnapshot()
  );

  useEffect(() => {
    const unsubscribe = pwaLifecycle.subscribe(setSnapshot);
    void pwaLifecycle.refreshDiagnostics();
    return unsubscribe;
  }, []);

  return {
    ...snapshot,
    refreshDiagnostics: () => pwaLifecycle.refreshDiagnostics(),
    checkForUpdates: () => pwaLifecycle.checkForUpdates(),
    applyUpdate: () => pwaLifecycle.applyUpdate(),
  };
}
