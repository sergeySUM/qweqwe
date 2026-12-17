import React from 'react';
import { User, UserRole } from '../../types/hospital';
import {
  UserCircle2,
  CalendarDays,
  FileText,
  CalendarRange,
  UserPlus,
  Receipt,
  ClipboardList,
  Activity,
  Pill,
  Clock,
  ShieldAlert,
  Sliders,
  Users2,
  KeyRound,
  Smartphone,
  X
} from 'lucide-react';

interface SidebarProps {
  currentUser: User;
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeTab,
  onSelectTab,
  mobileOpen = false,
  onCloseMobile
}) => {
  const getNavItems = (role: UserRole): NavItem[] => {
    switch (role) {
      case 'PACIENTE':
        return [
          { id: 'rf01', label: 'Mi Perfil y Facturación', icon: <UserCircle2 className="w-4 h-4" /> },
          { id: 'rf02', label: 'Reserva de Turnos', icon: <CalendarDays className="w-4 h-4" /> },
          { id: 'rf03', label: 'Historial, Recetas y Órdenes', icon: <FileText className="w-4 h-4" /> }
        ];
      case 'RECEPCIONISTA':
        return [
          { id: 'rf04', label: 'Agenda Global de Médicos', icon: <CalendarRange className="w-4 h-4" /> },
          { id: 'rf05', label: 'Admisión y Sala de Espera', icon: <UserPlus className="w-4 h-4" /> },
          { id: 'rf06', label: 'Control de Caja y Pagos', icon: <Receipt className="w-4 h-4" /> }
        ];
      case 'MEDICO':
        return [
          { id: 'rf07', label: 'Ficha Clínica de Pacientes', icon: <ClipboardList className="w-4 h-4" /> },
          { id: 'rf08', label: 'Registro de Evolución', icon: <Activity className="w-4 h-4" /> },
          { id: 'rf09', label: 'Emisión de Recetas y Órdenes', icon: <Pill className="w-4 h-4" /> },
          { id: 'rf10', label: 'Mi Horario y Disponibilidad', icon: <Clock className="w-4 h-4" /> }
        ];
      case 'ADMINISTRADOR':
        return [
          { id: 'rf11', label: 'ABM de Usuarios y Cuentas', icon: <Users2 className="w-4 h-4" /> },
          { id: 'rf11_rights', label: 'Matriz de Derechos y Permisos', icon: <KeyRound className="w-4 h-4" /> },
          { id: 'rf12', label: 'Auditoría de Accesos (Logs)', icon: <ShieldAlert className="w-4 h-4" /> },
          { id: 'rf13', label: 'Configuración y Tarifas', icon: <Sliders className="w-4 h-4" /> },
          { id: 'rf14', label: 'Arquitectura PWA y TWA', icon: <Smartphone className="w-4 h-4" /> }
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems(currentUser.role);

  const handleMobileSelect = (tabId: string) => {
    onSelectTab(tabId);
    onCloseMobile?.();
  };

  const renderNavBody = (onItemSelect: (id: string) => void) => (
    <>
      <div className="p-4 border-b border-slate-800 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Panel de Trabajo
          </div>
          <div className="font-medium text-slate-100 mt-1 text-sm truncate">
            {currentUser.name}
          </div>
          <div className="text-xs text-cyan-400 font-mono mt-0.5 truncate">
            {currentUser.specialtyName || currentUser.role}
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Cerrar menú lateral"
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
        {navItems.map(item => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onItemSelect(item.id)}
              className={`w-full flex items-center px-3 min-h-[42px] rounded-lg text-xs font-medium transition-colors cursor-pointer text-left ${
                isActive
                  ? 'bg-cyan-700 text-white font-semibold shadow-xs'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <div className="flex items-center gap-2.5 truncate">
                <span className={isActive ? 'text-white' : 'text-slate-400'}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 text-[11px] text-slate-400 space-y-1">
        <div className="flex justify-between">
          <span>Servidor HCE</span>
          <span className="text-emerald-400 font-mono">Conectado</span>
        </div>
        <div className="flex justify-between">
          <span>Seguridad HCE</span>
          <span className="font-mono">Auditada v1.4</span>
        </div>
        <div className="text-[10px] text-slate-500 pt-1">
          Sanatorio MediCore © 2026
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Quick-Switch Strip (Android / Small Screens) */}
      <div className="lg:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
        {navItems.map(item => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-cyan-800 text-white font-semibold'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex w-64 bg-slate-900 text-slate-200 border-r border-slate-800 flex-col shrink-0 min-h-[calc(100vh-4rem)]">
        {renderNavBody(onSelectTab)}
      </aside>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Menú lateral">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-slate-900 text-slate-200 border-r border-slate-800 flex flex-col h-full shadow-2xl">
            {renderNavBody(handleMobileSelect)}
          </aside>
        </div>
      )}
    </>
  );
};
