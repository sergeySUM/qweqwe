import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  Wifi,
  WifiOff,
  ExternalLink,
  Smartphone,
  Layers,
  FileJson,
  ShieldCheck,
  Database,
  Save,
  X,
  Lock,
  MonitorSmartphone,
  AlertTriangle
} from 'lucide-react';
import { usePWALifecycle } from '../../hooks/usePWALifecycle';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { storageService } from '../../services/storageService';

type SectionTab = 'manifest' | 'sw' | 'twa' | 'audit';

interface PWAArchitectureCenterProps {
  canPersistTwaConfig?: boolean;
  onClose?: () => void;
}

interface ManifestData {
  id?: string;
  name?: string;
  short_name?: string;
  description?: string;
  start_url?: string;
  scope?: string;
  display?: string;
  orientation?: string;
  lang?: string;
  theme_color?: string;
  background_color?: string;
  categories?: string[];
  prefer_related_applications?: boolean;
  icons?: Array<{
    src: string;
    sizes: string;
    type: string;
    purpose?: string;
  }>;
}

const PUBLISHED_URL = 'https://ais-pre-xmg4d7v2ddxzkxtcuxgfuw-198036697769.us-east1.run.app';

export const PWAArchitectureCenter: React.FC<PWAArchitectureCenterProps> = ({
  canPersistTwaConfig = false,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<SectionTab>('manifest');
  const [manifestData, setManifestData] = useState<ManifestData | null>(null);
  const [manifestError, setManifestError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [simulateOfflinePreview, setSimulateOfflinePreview] = useState(false);
  const [viewportMetrics, setViewportMetrics] = useState(() => ({
    innerWidth: typeof window !== 'undefined' ? window.innerWidth : 0,
    innerHeight: typeof window !== 'undefined' ? window.innerHeight : 0,
    scrollWidth: typeof document !== 'undefined' ? document.documentElement.scrollWidth : 0,
    hasViewportMeta:
      typeof document !== 'undefined'
        ? Boolean(document.querySelector('meta[name="viewport"]'))
        : true,
  }));

  const measureViewport = () => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    setViewportMetrics({
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      hasViewportMeta: Boolean(document.querySelector('meta[name="viewport"]')),
    });
  };

  useEffect(() => {
    measureViewport();
    window.addEventListener('resize', measureViewport);
    return () => window.removeEventListener('resize', measureViewport);
  }, [activeTab]);

  const sw = usePWALifecycle();
  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const initialSettings = storageService.getSettings();
  const [twaPackageName, setTwaPackageName] = useState<string>(
    initialSettings.twaConfig?.packageName || 'com.medicore.sanatorio.twa'
  );
  const [twaFingerprintsText, setTwaFingerprintsText] = useState<string>(
    (initialSettings.twaConfig?.sha256Fingerprints || []).join('\n')
  );
  const [twaSavedNotice, setTwaSavedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/manifest.webmanifest', { cache: 'no-store' })
      .then(async res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as ManifestData;
      })
      .then(json => {
        if (active) {
          setManifestData(json);
          setManifestError(null);
        }
      })
      .catch(() => {
        if (active) {
          setManifestError('No se pudo leer /manifest.webmanifest desde la red (se requiere build o dev-server activo).');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(prev => (prev === key ? null : prev)), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const parsedFingerprints = twaFingerprintsText
    .split(/[\n,]+/)
    .map(s => s.trim())
    .filter(Boolean);

  const assetLinksPayload = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: twaPackageName.trim() || 'com.medicore.sanatorio.twa',
        sha256_cert_fingerprints: parsedFingerprints,
      },
    },
  ];

  const handleSaveTwaSettings = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPersistTwaConfig) return;
    const current = storageService.getSettings();
    storageService.saveSettings({
      ...current,
      twaConfig: {
        packageName: twaPackageName.trim() || 'com.medicore.sanatorio.twa',
        sha256Fingerprints: parsedFingerprints,
      },
    });
    setTwaSavedNotice(true);
    setTimeout(() => setTwaSavedNotice(false), 3000);
  };

  const manifestMandatoryRows = [
    {
      prop: 'name',
      value: manifestData?.name || 'MediCore - Sistema de Gestión Hospitalaria',
      importance:
        'Nombre completo mostrado en el cuadro de diálogo de instalación, tienda Android (TWA) y pantalla de bienvenida (splash screen).',
    },
    {
      prop: 'short_name',
      value: manifestData?.short_name || 'MediCore',
      importance:
        'Etiqueta compacta (máximo 12 caracteres) debajo del ícono en el escritorio o cajón de aplicaciones móviles sin truncarse con puntos suspensivos.',
    },
    {
      prop: 'start_url',
      value: manifestData?.start_url || '/',
      importance:
        'Ruta inicial que se abre cuando el usuario inicia la app desde su dispositivo instalado; garantiza que siempre arranque en el portal principal.',
    },
    {
      prop: 'display',
      value: manifestData?.display || 'standalone',
      importance:
        'Oculta la barra de direcciones y controles del navegador para ofrecer una ventana independiente similar a una aplicación nativa.',
    },
    {
      prop: 'icons',
      value: `${manifestData?.icons?.length ?? 3} iconos PNG (192x192 any, 512x512 any, 512x512 maskable)`,
      importance:
        'Provee los recursos gráficos exigidos por Chromium/PWABuilder para la pantalla de inicio, splash screen y máscaras adaptativas de Android.',
    },
    {
      prop: 'theme_color',
      value: manifestData?.theme_color || '#0e7490',
      colorSwatch: manifestData?.theme_color || '#0e7490',
      importance:
        'Tiñe la barra de estado del sistema móvil y la barra de título en escritorio integrando la identidad cromática de MediCore.',
    },
    {
      prop: 'background_color',
      value: manifestData?.background_color || '#f8fafc',
      colorSwatch: manifestData?.background_color || '#f8fafc',
      importance:
        'Define el color de fondo inmediato de la splash screen antes de que se carguen las hojas de estilo y React.',
    },
  ];

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : PUBLISHED_URL;

  const effectiveOfflinePreview = !isOnline || simulateOfflinePreview;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-cyan-800">
            Arquitectura Web Progresiva · Estándar W3C & PWABuilder
          </p>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Web App Manifest, Service Workers y Trusted Web Activity (TWA)
          </h2>
          <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">
            Inspección técnica en vivo de la configuración PWA de MediCore: propiedades obligatorias del manifiesto, ciclo de vida del Service Worker, estrategias de caché offline y empaquetado nativo para Android mediante PWABuilder.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={() => void install()}
              className="px-3 py-1.5 bg-cyan-800 hover:bg-cyan-900 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              Instalar PWA ahora
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              aria-label="Cerrar panel PWA y TWA"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Segmented Navigation Tabs */}
      <div
        className="flex max-w-full overflow-x-auto items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg"
        role="tablist"
        aria-label="Secciones de arquitectura PWA"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'manifest'}
          onClick={() => setActiveTab('manifest')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'manifest'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileJson className="w-3.5 h-3.5 text-cyan-700" />
          <span>1. Web App Manifest</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'sw'}
          onClick={() => setActiveTab('sw')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'sw'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-cyan-700" />
          <span>2. Service Workers y Offline</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'twa'}
          onClick={() => setActiveTab('twa')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'twa'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-cyan-700" />
          <span>3. Trusted Web Activity (TWA)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'audit'}
          onClick={() => setActiveTab('audit')}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeTab === 'audit'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <MonitorSmartphone className="w-3.5 h-3.5 text-cyan-700" />
          <span>4. Auditoría HTTPS y Móvil</span>
        </button>
      </div>

      {/* SECTION 1: WEB APP MANIFEST */}
      {activeTab === 'manifest' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Estructura y Propiedades Obligatorias (/manifest.webmanifest)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Documento JSON enlazado en el &lt;head&gt; que describe la identidad, apariencia de ventana y recursos visuales de la aplicación instalable.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <a
                  href="/manifest.webmanifest"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-800 hover:text-cyan-950 whitespace-nowrap"
                >
                  <span>Abrir JSON en vivo</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {manifestData && (
                  <button
                    type="button"
                    onClick={() => void handleCopy('manifest', JSON.stringify(manifestData, null, 2))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === 'manifest' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'manifest' ? 'Copiado' : 'Copiar JSON'}</span>
                  </button>
                )}
              </div>
            </div>

            {manifestError && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                {manifestError}
              </div>
            )}

            {/* Mandatory properties table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Propiedad</th>
                    <th className="py-2.5 pr-4 font-semibold">Valor en MediCore</th>
                    <th className="py-2.5 font-semibold">Importancia para la experiencia de instalación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {manifestMandatoryRows.map(row => (
                    <tr key={row.prop} className="align-top">
                      <td className="py-3 pr-4 font-mono font-semibold text-cyan-800 whitespace-nowrap">
                        {row.prop}
                      </td>
                      <td className="py-3 pr-4 text-slate-900 font-medium">
                        <div className="flex items-center gap-2">
                          {row.colorSwatch && (
                            <span
                              className="w-4 h-4 rounded-sm border border-slate-300 shrink-0"
                              style={{ backgroundColor: row.colorSwatch }}
                              aria-hidden="true"
                            />
                          )}
                          <span className="font-mono text-[11px] break-all">{row.value}</span>
                        </div>
                      </td>
                      <td className="py-3 text-slate-600 leading-relaxed max-w-md">
                        {row.importance}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Extra identifiers */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span>Identidad adicional configurada:</span>
              <span className="font-mono text-slate-900">id: "{manifestData?.id || '/'}"</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-900">scope: "{manifestData?.scope || '/'}"</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-900">prefer_related_applications: false</span>
            </div>
          </div>

          {/* Icon Assets Grid */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Iconos Generados y Zona Segura (Any vs Maskable vs iOS)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Separar <code className="font-mono text-slate-800">purpose: "any"</code> de <code className="font-mono text-slate-800">purpose: "maskable"</code> evita recortes en lanzadores circulares de Android.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 border border-slate-200 rounded-lg flex items-center gap-3.5 bg-slate-50/50">
                <img src="/pwa-192x192.png" alt="Icono PWA 192x192" className="w-12 h-12 rounded-lg border border-slate-200 shrink-0" />
                <div className="min-w-0 text-xs">
                  <div className="font-mono font-semibold text-slate-900 tabular-nums">192 × 192 px</div>
                  <div className="text-slate-500">purpose: "any"</div>
                </div>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg flex items-center gap-3.5 bg-slate-50/50">
                <img src="/pwa-512x512.png" alt="Icono PWA 512x512" className="w-12 h-12 rounded-lg border border-slate-200 shrink-0" />
                <div className="min-w-0 text-xs">
                  <div className="font-mono font-semibold text-slate-900 tabular-nums">512 × 512 px</div>
                  <div className="text-slate-500">purpose: "any" (Splash)</div>
                </div>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg flex items-center gap-3.5 bg-slate-50/50">
                <img src="/pwa-maskable-512x512.png" alt="Icono Maskable Android 512x512" className="w-12 h-12 rounded-full border border-slate-200 shrink-0 object-cover" />
                <div className="min-w-0 text-xs">
                  <div className="font-mono font-semibold text-slate-900 tabular-nums">512 × 512 px</div>
                  <div className="text-slate-500">purpose: "maskable" (Zona 62%)</div>
                </div>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg flex items-center gap-3.5 bg-slate-50/50">
                <img src="/apple-touch-icon.png" alt="Apple Touch Icon 180x180" className="w-12 h-12 rounded-xl border border-slate-200 shrink-0" />
                <div className="min-w-0 text-xs">
                  <div className="font-mono font-semibold text-slate-900 tabular-nums">180 × 180 px</div>
                  <div className="text-slate-500">iOS apple-touch-icon</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: SERVICE WORKERS & OFFLINE */}
      {activeTab === 'sw' && (
        <div className="space-y-6">
          {/* Lifecycle Live Telemetry */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Ciclo de Vida del Service Worker (Estado en Tiempo Real)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  El Service Worker actúa como proxy programable en segundo plano entre la app y la red.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void sw.checkForUpdates()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Buscar actualización</span>
                </button>
                {sw.needRefresh && (
                  <button
                    type="button"
                    onClick={() => void sw.applyUpdate()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-800 hover:bg-cyan-900 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Aplicar nueva versión</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3 Lifecycle Phases */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 border border-slate-200 rounded-lg space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">01. Registro</span>
                  <span className="text-emerald-700 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{sw.supported ? 'Iniciado' : 'No soportado'}</span>
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Al iniciar MediCore, <code className="font-mono text-slate-800">pwaLifecycle.init()</code> ejecuta <code className="font-mono text-slate-800">navigator.serviceWorker.register()</code> sobre el alcance raíz.
                </p>
                <div className="text-[11px] font-mono text-slate-500 truncate" title={sw.scope || '/'}>
                  scope: {sw.scope || '/'}
                </div>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">02. Instalación</span>
                  <span className="text-emerald-700 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {sw.phase === 'installing'
                        ? 'Instalando...'
                        : sw.offlineReady || sw.phase === 'active'
                          ? 'Precache listo'
                          : 'Pendiente'}
                    </span>
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Durante el evento <code className="font-mono text-slate-800">install</code>, Workbox descarga y guarda en Cache Storage el HTML, scripts, hojas CSS e imágenes locales.
                </p>
                <div className="text-[11px] font-mono text-slate-500 truncate" title={sw.scriptURL || ''}>
                  worker: {sw.scriptURL ? new URL(sw.scriptURL).pathname : 'dev-sw.js / sw.js'}
                </div>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">03. Activación</span>
                  <span className={`font-medium flex items-center gap-1 ${
                    sw.phase === 'active' ? 'text-emerald-700' : 'text-amber-700'
                  }`}>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {sw.phase === 'active'
                        ? 'Activo y controlando'
                        : sw.phase === 'waiting'
                          ? 'Esperando reinicio'
                          : sw.phase}
                    </span>
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  El evento <code className="font-mono text-slate-800">activate</code> purga cachés antiguos y toma control (<code className="font-mono text-slate-800">clientsClaim</code> + <code className="font-mono text-slate-800">autoUpdate</code>) para interceptar peticiones <code className="font-mono text-slate-800">fetch</code>.
                </p>
                <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                  cachés activos: {sw.caches.length}
                </div>
              </div>
            </div>
          </div>

          {/* Cache Strategies + Live Cache Storage Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Estrategias de Caché Configuradas (Workbox)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Cada tipo de recurso usa la estrategia adecuada para equilibrar velocidad offline e integridad clínica.
                </p>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                <div className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">Precache (Instalación)</span>
                    <span className="font-mono text-[11px] text-cyan-800">**/*.&#123;js,css,html,png,svg,jpg&#125;</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Entrega instantánea desde caché local para toda la interfaz React, iconos y fotografías médicas del portal, habilitando el arranque sin conexión.
                  </p>
                </div>

                <div className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">CacheFirst</span>
                    <span className="font-mono text-[11px] text-cyan-800">fonts.googleapis.com / fonts.gstatic.com</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Sirve las tipografías Plus Jakarta Sans y JetBrains Mono directamente desde caché (expiración 365 días, máx. 10 entradas) sin consumir datos repetidos.
                  </p>
                </div>

                <div className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">NetworkOnly (Exclusión Clínica)</span>
                    <span className="font-mono text-[11px] text-cyan-800">/api/* y /.well-known/*</span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Evita cachear turnos, historia clínica, pagos y el stream SSE en tiempo real; además excluye <code className="font-mono text-slate-800">navigateFallbackDenylist</code> para que ninguna API devuelva HTML.
                  </p>
                </div>
              </div>
            </div>

            {/* Live Cache Storage + Offline Simulator */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Database className="w-4 h-4 text-cyan-700" />
                    <span>Cache Storage Actual</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => void sw.refreshDiagnostics()}
                    className="text-xs font-semibold text-cyan-800 hover:text-cyan-950 cursor-pointer"
                  >
                    Actualizar
                  </button>
                </div>

                {sw.caches.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    En desarrollo Vite, Workbox almacena los recursos al compilar o navegar; tras <code className="font-mono">npm run build</code> verás aquí el bucket <code className="font-mono">workbox-precache-v2</code>.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {sw.caches.map(bucket => (
                      <div key={bucket.name} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-slate-900 truncate">{bucket.name}</span>
                          <span className="font-mono text-slate-600 tabular-nums shrink-0">{bucket.count} archivos</span>
                        </div>
                        {bucket.sampleUrls.length > 0 && (
                          <div className="text-[11px] font-mono text-slate-500 truncate">
                            {bucket.sampleUrls.join(' · ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-900">Manejo de Conectividad Offline</span>
                  <span className={`font-semibold flex items-center gap-1.5 ${
                    effectiveOfflinePreview ? 'text-amber-700' : 'text-emerald-700'
                  }`}>
                    {effectiveOfflinePreview ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
                    <span>{effectiveOfflinePreview ? 'Sin conexión' : 'En línea'}</span>
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  Al perder conectividad (<code className="font-mono text-slate-800">window.offline</code> / <code className="font-mono text-slate-800">navigator.onLine</code>), MediCore muestra un aviso persistente y mantiene los datos clínicos cargados en <code className="font-mono text-slate-800">localStorage</code> hasta recuperar la red.
                </p>

                <button
                  type="button"
                  onClick={() => setSimulateOfflinePreview(v => !v)}
                  className="w-full py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg border border-slate-300 transition-colors cursor-pointer"
                >
                  {simulateOfflinePreview ? 'Detener vista previa offline' : 'Previsualizar aviso de modo sin conexión'}
                </button>

                {simulateOfflinePreview && (
                  <div className="flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white">
                    <WifiOff className="w-4 h-4 shrink-0" />
                    <span>Modo sin conexión · Usando datos locales en caché</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: TRUSTED WEB ACTIVITY (TWA) VIA PWABUILDER */}
      {activeTab === 'twa' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Trusted Web Activity (TWA): Empaquetado Nativo Android con PWABuilder
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Cómo convertir la PWA MediCore en un paquete APK / AAB publicable en Google Play Store sin barra de navegador.
                </p>
              </div>
              <a
                href="https://www.pwabuilder.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-800 hover:bg-cyan-900 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span>Abrir PWABuilder</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-4 border border-slate-200 rounded-lg space-y-1.5">
                <div className="font-bold text-slate-900">01. Protocolo Chrome Custom Tabs</div>
                <p className="text-slate-600 leading-relaxed">
                  TWA no usa una WebView limitada: abre la PWA con el motor completo de Google Chrome en Android, heredando caché del Service Worker, WebAuthn y rendimiento nativo.
                </p>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg space-y-1.5">
                <div className="font-bold text-slate-900">02. Contenedor APK / AAB</div>
                <p className="text-slate-600 leading-relaxed">
                  PWABuilder lee el <code className="font-mono text-slate-800">manifest.webmanifest</code>, genera el proyecto Android con los iconos <code className="font-mono text-slate-800">maskable</code>, splash screen nativo y firma el binario con un keystore.
                </p>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg space-y-1.5">
                <div className="font-bold text-slate-900">03. Digital Asset Links</div>
                <p className="text-slate-600 leading-relaxed">
                  Para ocultar la barra de URL de Chrome, Android valida la propiedad del dominio consultando <code className="font-mono text-slate-800">/.well-known/assetlinks.json</code> y comparando el SHA-256 de firma.
                </p>
              </div>

              <div className="p-4 border border-slate-200 rounded-lg space-y-1.5">
                <div className="font-bold text-slate-900">04. Actualizaciones Instantáneas</div>
                <p className="text-slate-600 leading-relaxed">
                  Cada cambio publicado en el servidor web o en el Service Worker se refleja automáticamente en la app Android instalada sin recompilar el APK en Play Store.
                </p>
              </div>
            </div>
          </div>

          {/* Digital Asset Links Configurator & PWABuilder URL Helper */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleSaveTwaSettings} className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-cyan-700" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Endpoint Digital Asset Links (/.well-known/assetlinks.json)
                  </h3>
                </div>
                {twaSavedNotice && (
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Guardado en servidor</span>
                  </span>
                )}
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1.5">
                <div className="text-slate-500 font-medium">URL pública para analizar en PWABuilder:</div>
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-[11px] text-slate-900 truncate">{PUBLISHED_URL}</code>
                  <button
                    type="button"
                    onClick={() => void handleCopy('pwabuilder-url', PUBLISHED_URL)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 font-semibold rounded-md cursor-pointer shrink-0"
                  >
                    {copiedKey === 'pwabuilder-url' ? <Check className="w-3 h-3 text-emerald-700" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === 'pwabuilder-url' ? 'Copiado' : 'Copiar URL'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Android Package Name (ID de paquete TWA)
                </label>
                <input
                  type="text"
                  value={twaPackageName}
                  onChange={e => setTwaPackageName(e.target.value)}
                  placeholder="com.medicore.sanatorio.twa"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  SHA-256 Cert Fingerprints (entregado por PWABuilder / Play Console)
                </label>
                <textarea
                  rows={3}
                  value={twaFingerprintsText}
                  onChange={e => setTwaFingerprintsText(e.target.value)}
                  placeholder="Ej: 14:6D:E9:83:C5:73:06:50:D8:EE:B9:95:2F:34:FC:64:16:A0:83:42:E6:1D:BE:A8:8A:04:96:B2:3F:CF:44:E5"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-[11px] text-slate-900"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <a
                  href={`${currentOrigin}/.well-known/assetlinks.json`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-cyan-800 hover:text-cyan-950"
                >
                  <span>Abrir /.well-known/assetlinks.json</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                {canPersistTwaConfig ? (
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar en Servidor</span>
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-500">
                    Inicia sesión como Administrador para persistir huellas SHA-256.
                  </span>
                )}
              </div>
            </form>

            {/* Live assetlinks.json output */}
            <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="font-bold text-slate-900">
                  Vista previa en vivo de assetlinks.json
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy('assetlinks', JSON.stringify(assetLinksPayload, null, 2))}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-md cursor-pointer"
                >
                  {copiedKey === 'assetlinks' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'assetlinks' ? 'Copiado' : 'Copiar JSON'}</span>
                </button>
              </div>

              <pre className="p-4 bg-slate-900 text-slate-100 rounded-lg overflow-x-auto font-mono text-[11px] leading-relaxed">
                {JSON.stringify(assetLinksPayload, null, 2)}
              </pre>

              <p className="text-slate-600 leading-relaxed">
                Este endpoint ya está activo en el servidor Express con <code className="font-mono text-slate-800">Content-Type: application/json</code> y excluido del caché offline del Service Worker para reflejar de inmediato cualquier huella SHA-256 de firma Android.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: LIVE HTTPS, INSTALLABILITY & MOBILE RESPONSIVE AUDIT */}
      {activeTab === 'audit' && (() => {
        const isHttps =
          typeof window !== 'undefined' && window.location.protocol === 'https:';
        const isSecure =
          typeof window !== 'undefined' && window.isSecureContext;
        const hasAny192 = Boolean(
          manifestData?.icons?.some(
            i => i.sizes === '192x192' && i.purpose !== 'maskable'
          )
        );
        const hasAny512 = Boolean(
          manifestData?.icons?.some(
            i => i.sizes === '512x512' && i.purpose !== 'maskable'
          )
        );
        const hasMaskable512 = Boolean(
          manifestData?.icons?.some(
            i => i.sizes === '512x512' && i.purpose === 'maskable'
          )
        );
        const manifestOk = Boolean(
          manifestData?.name &&
            manifestData?.short_name &&
            manifestData?.start_url &&
            manifestData?.display === 'standalone' &&
            hasAny192 &&
            hasAny512 &&
            hasMaskable512
        );
        const swActive = sw.supported && sw.phase === 'active';
        const overflowPx = Math.max(
          0,
          viewportMetrics.scrollWidth - viewportMetrics.innerWidth
        );
        const mobileOk = viewportMetrics.hasViewportMeta && overflowPx === 0;

        return (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Auditoría en Vivo: HTTPS, Instalabilidad PWA y Viewport Android
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Verificación en tiempo real sobre la sesión actual del navegador para confirmar los 4 requisitos técnicos de despliegue.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    measureViewport();
                    void sw.refreshDiagnostics();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Re-evaluar Auditoría</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {/* 1. HTTPS */}
                <div className="p-4 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-cyan-700" />
                      <span>01. Protocolo Seguro (HTTPS)</span>
                    </span>
                    <span
                      className={`font-semibold flex items-center gap-1 ${
                        isSecure ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {isSecure ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isHttps
                          ? 'HTTPS Activo'
                          : isSecure
                            ? 'Contexto Seguro Local'
                            : 'Requiere HTTPS'}
                      </span>
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    El servidor Express configura <code className="font-mono text-slate-800">trust proxy</code> y cabeceras seguras para operar tras TLS en Cloud Run, Vercel o Firebase Hosting.
                  </p>
                  <div className="text-[11px] font-mono text-slate-500 truncate">
                    origen: {currentOrigin} · isSecureContext: {String(isSecure)}
                  </div>
                </div>

                {/* 2. Web Manifest & Adaptive Icons */}
                <div className="p-4 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <FileJson className="w-4 h-4 text-cyan-700" />
                      <span>02. Manifiesto Web e Íconos Adaptables</span>
                    </span>
                    <span
                      className={`font-semibold flex items-center gap-1 ${
                        manifestOk ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{manifestOk ? 'Sin errores de máscara' : 'Verificando...'}</span>
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Incluye <code className="font-mono text-slate-800">192x192</code> y <code className="font-mono text-slate-800">512x512</code> (<code className="font-mono text-slate-800">purpose: "any"</code>) más <code className="font-mono text-slate-800">512x512</code> (<code className="font-mono text-slate-800">purpose: "maskable"</code>) con margen seguro del 62%, evitando recortes en Android.
                  </p>
                  <div className="text-[11px] font-mono text-slate-500">
                    /manifest.webmanifest · /manifest.json · /apple-touch-icon.png
                  </div>
                </div>

                {/* 3. Active Service Worker */}
                <div className="p-4 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-cyan-700" />
                      <span>03. Service Worker Activo</span>
                    </span>
                    <span
                      className={`font-semibold flex items-center gap-1 ${
                        swActive ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {swActive ? 'Activo e instalable' : `Estado: ${sw.phase}`}
                      </span>
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Registro automático mediante <code className="font-mono text-slate-800">vite-plugin-pwa</code> + Workbox precaching para carga offline de recursos estáticos y auditoría de instalabilidad.
                  </p>
                  <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                    cachés: {sw.caches.length} · offlineReady: {String(sw.offlineReady)}
                  </div>
                </div>

                {/* 4. Mobile-First Viewport Check */}
                <div className="p-4 border border-slate-200 rounded-lg space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <MonitorSmartphone className="w-4 h-4 text-cyan-700" />
                      <span>04. Experiencia Móvil (Android / Viewport)</span>
                    </span>
                    <span
                      className={`font-semibold flex items-center gap-1 ${
                        mobileOk ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {mobileOk ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {mobileOk
                          ? '0 px desborde horizontal'
                          : `${overflowPx} px de desborde`}
                      </span>
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Barra superior adaptable, menú lateral en drawer + pestañas deslizables en móvil, formularios Firebase Auth apilados en 1 columna y contenedores de tabla con scroll interno.
                  </p>
                  <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                    viewport: {viewportMetrics.innerWidth}×{viewportMetrics.innerHeight} px · scrollWidth: {viewportMetrics.scrollWidth} px
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
