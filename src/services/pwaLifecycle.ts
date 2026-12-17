import { registerSW } from 'virtual:pwa-register';

export type SwLifecyclePhase =
  | 'unsupported'
  | 'registering'
  | 'installing'
  | 'waiting'
  | 'active'
  | 'error';

export interface CacheBucketInfo {
  name: string;
  count: number;
  sampleUrls: string[];
}

export interface PWALifecycleSnapshot {
  supported: boolean;
  phase: SwLifecyclePhase;
  scriptURL: string | null;
  scope: string | null;
  needRefresh: boolean;
  offlineReady: boolean;
  errorMessage: string | null;
  lastCheckedAt: string | null;
  caches: CacheBucketInfo[];
}

type Listener = (snapshot: PWALifecycleSnapshot) => void;

class PWALifecycleManager {
  private snapshot: PWALifecycleSnapshot = {
    supported: typeof navigator !== 'undefined' && 'serviceWorker' in navigator,
    phase:
      typeof navigator !== 'undefined' && 'serviceWorker' in navigator
        ? 'registering'
        : 'unsupported',
    scriptURL: null,
    scope: null,
    needRefresh: false,
    offlineReady: false,
    errorMessage: null,
    lastCheckedAt: null,
    caches: [],
  };

  private listeners = new Set<Listener>();
  private updateFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
  private registration: ServiceWorkerRegistration | null = null;
  private initialized = false;

  public init() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    if (!('serviceWorker' in navigator)) {
      this.updateSnapshot({ supported: false, phase: 'unsupported' });
      return;
    }

    this.updateFn = registerSW({
      immediate: true,
      onNeedRefresh: () => {
        this.updateSnapshot({
          needRefresh: true,
          phase: 'waiting',
          lastCheckedAt: new Date().toISOString(),
        });
      },
      onOfflineReady: () => {
        this.updateSnapshot({
          offlineReady: true,
          phase: 'active',
          lastCheckedAt: new Date().toISOString(),
        });
        void this.refreshDiagnostics();
      },
      onRegisteredSW: (_swUrl, reg) => {
        if (reg) {
          this.attachRegistration(reg);
        }
        void this.refreshDiagnostics();
      },
      onRegisterError: (error) => {
        this.updateSnapshot({
          phase: 'error',
          errorMessage: error instanceof Error ? error.message : String(error),
          lastCheckedAt: new Date().toISOString(),
        });
      },
    });

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      void this.refreshDiagnostics();
    });
  }

  private attachRegistration(reg: ServiceWorkerRegistration) {
    this.registration = reg;
    const activeWorker = reg.active || reg.waiting || reg.installing;
    const derivedPhase: SwLifecyclePhase = reg.waiting
      ? 'waiting'
      : reg.installing
        ? 'installing'
        : reg.active
          ? 'active'
          : 'registering';

    this.updateSnapshot({
      phase: derivedPhase,
      scriptURL: activeWorker?.scriptURL || null,
      scope: reg.scope || null,
      offlineReady: Boolean(reg.active) || this.snapshot.offlineReady,
      lastCheckedAt: new Date().toISOString(),
    });

    const trackWorker = (worker: ServiceWorker | null) => {
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        void this.refreshDiagnostics();
      });
    };

    trackWorker(reg.installing);
    trackWorker(reg.waiting);
    trackWorker(reg.active);

    reg.addEventListener('updatefound', () => {
      trackWorker(reg.installing);
      void this.refreshDiagnostics();
    });
  }

  private updateSnapshot(partial: Partial<PWALifecycleSnapshot>) {
    this.snapshot = { ...this.snapshot, ...partial };
    this.listeners.forEach(fn => fn(this.snapshot));
  }

  public getSnapshot(): PWALifecycleSnapshot {
    return this.snapshot;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.snapshot);
    return () => this.listeners.delete(listener);
  }

  public async refreshDiagnostics(): Promise<PWALifecycleSnapshot> {
    if (typeof window === 'undefined') return this.snapshot;

    let cachesList: CacheBucketInfo[] = [];
    if ('caches' in window) {
      try {
        const names = await window.caches.keys();
        cachesList = await Promise.all(
          names.map(async name => {
            const cache = await window.caches.open(name);
            const requests = await cache.keys();
            return {
              name,
              count: requests.length,
              sampleUrls: requests.slice(0, 6).map(r => {
                try {
                  return new URL(r.url).pathname;
                } catch {
                  return r.url;
                }
              }),
            };
          })
        );
      } catch {
        cachesList = [];
      }
    }

    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          this.registration = reg;
          const worker = reg.active || reg.waiting || reg.installing;
          const phase: SwLifecyclePhase = reg.waiting
            ? 'waiting'
            : reg.installing
              ? 'installing'
              : reg.active
                ? 'active'
                : 'registering';
          this.updateSnapshot({
            phase,
            scriptURL: worker?.scriptURL || this.snapshot.scriptURL,
            scope: reg.scope,
            offlineReady: Boolean(reg.active) || this.snapshot.offlineReady,
            caches: cachesList,
            lastCheckedAt: new Date().toISOString(),
          });
          return this.snapshot;
        }
      } catch {
        // Keep current registration snapshot
      }
    }

    this.updateSnapshot({
      caches: cachesList,
      lastCheckedAt: new Date().toISOString(),
    });
    return this.snapshot;
  }

  public async checkForUpdates(): Promise<void> {
    try {
      const reg = this.registration || (await navigator.serviceWorker?.getRegistration());
      if (reg) {
        await reg.update();
      }
    } catch {
      // Ignore update errors when offline
    }
    await this.refreshDiagnostics();
  }

  public async applyUpdate(): Promise<void> {
    if (this.updateFn) {
      await this.updateFn(true);
    }
  }
}

export const pwaLifecycle = new PWALifecycleManager();
