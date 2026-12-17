import React from 'react';
import { User, UserRole } from '../../types/hospital';
import { storageService } from '../../services/storageService';
import { authService } from '../../services/authService';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { 
  Building2, 
  UserCheck, 
  Stethoscope,
  Users,
  Shield,
  HeartPulse,
  LogOut,
  Menu,
  X
} from 'lucide-react';

interface NavbarProps {
  currentUser: User;
  onSelectRole?: (role: UserRole) => void;
  mobileMenuOpen?: boolean;
  onToggleMobileMenu?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  mobileMenuOpen = false,
  onToggleMobileMenu
}) => {

  const handleLogout = async () => {
    await authService.logout();
    storageService.logout();
  };

  const roleLabels: Record<UserRole, { label: string; icon: React.ReactNode; color: string }> = {
    PACIENTE: { label: 'Paciente', icon: <HeartPulse className="w-3.5 h-3.5" />, color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
    RECEPCIONISTA: { label: 'Recepcionista', icon: <Users className="w-3.5 h-3.5" />, color: 'text-blue-700 bg-blue-50 border-blue-200' },
    MEDICO: { label: 'Médico', icon: <Stethoscope className="w-3.5 h-3.5" />, color: 'text-cyan-700 bg-cyan-50 border-cyan-200' },
    ADMINISTRADOR: { label: 'Administrador', icon: <Shield className="w-3.5 h-3.5" />, color: 'text-purple-700 bg-purple-50 border-purple-200' }
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 h-16 min-w-0">
          {/* Zone 1: Mobile Menu Trigger + Brand Wordmark */}
          <div className="flex items-center gap-2.5 min-w-0">
            {onToggleMobileMenu && (
              <button
                type="button"
                onClick={onToggleMobileMenu}
                aria-label={mobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
                aria-expanded={mobileMenuOpen}
                className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            )}

            <div className="w-9 h-9 rounded-lg bg-cyan-700 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-sm sm:text-base font-bold tracking-tight text-slate-900 leading-tight truncate">
                MediCore Hospitalario
              </span>
              <span className="hidden sm:block text-[11px] text-slate-500 font-medium truncate">
                Gestión Clínica Integral
              </span>
            </div>
          </div>

          {/* Zone 3: Active User Profile & Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2 pl-2 border-l border-slate-200">
              {currentUser.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.name}
                  className="w-6 h-6 rounded-full object-cover border border-slate-300 shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-cyan-700 text-white flex items-center justify-center font-bold text-[10px] shrink-0">
                  {currentUser.name.charAt(0)}
                </div>
              )}
              <span className="hidden sm:inline text-xs font-bold text-slate-900 truncate max-w-[140px]">
                {currentUser.name}
              </span>
            </div>

            {/* Role indicator tag */}
            <span className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border ${roleLabels[currentUser.role].color}`}>
              <UserCheck className="w-3.5 h-3.5" />
              <span>{roleLabels[currentUser.role].label}</span>
            </span>

            <PWAInstallButton variant="subtle" />

            {/* Logout button (Salida del sistema seguro) */}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] bg-rose-50 hover:bg-rose-100 text-rose-700 hover:text-rose-900 border border-rose-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Cerrar Sesión y bloquear acceso"
              aria-label="Salir"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
