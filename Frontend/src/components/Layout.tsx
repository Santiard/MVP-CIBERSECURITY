import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import '../styles/theme.css';
import { getStoredAuthUser } from '../utils/auth';
import { requestNavigationLeave } from '../utils/navigationGuard';

const roleLabel: Record<string, string> = {
  admin: 'Administrador',
  evaluator: 'Evaluador',
  user_nivel_bajo: 'Usuario (Nivel Bajo)',
  user_nivel_medio: 'Usuario (Nivel Medio)',
  user_nivel_alto: 'Usuario (Nivel Alto)',
  user: 'Usuario', // legacy fallback
};

type TrailEntry = {
  fullPath: string;
  pathname: string;
  label: string;
};

const NAV_TRAIL_KEY = 'ray_nav_trail';

function getRouteLabel(pathname: string): string {
  if (pathname === '/HomePage') return 'Home';
  if (pathname === '/dashboard') return 'Dashboard';
  if (pathname === '/users') return 'Usuarios';
  if (pathname === '/users/new') return 'Nuevo Usuario';
  if (pathname === '/roles') return 'Roles';
  if (pathname === '/dimensions') return 'Dimensiones ISO';
  if (pathname === '/controls') return 'Controles ISO';
  if (pathname === '/organizations') return 'Organizaciones';
  if (pathname === '/organizations/new') return 'Nueva Organización';
  if (/^\/organizations\/\d+$/.test(pathname)) return 'Detalle de Organización';
  if (pathname === '/question-bank') return 'Banco de Preguntas';
  if (pathname === '/questionnaires') return 'Formularios';
  if (pathname === '/asignaciones') return 'Asignaciones';
  if (pathname === '/evaluations') return 'Evaluaciones';
  const wfMatch = pathname.match(/^\/evaluations\/(\d+)\/workflow$/);
  if (wfMatch) return `Evaluación #${wfMatch[1]}`;
  if (pathname === '/results-dashboard') return 'Resultados (Power BI)';
  const pbiMatch = pathname.match(/^\/results-dashboard\/([^/]+)$/);
  if (pbiMatch) return `Power BI #${pbiMatch[1]}`;
  if (pathname === '/reports') return 'Reportes';
  const repViewMatch = pathname.match(/^\/reports\/([^/]+)\/report$/);
  if (repViewMatch) return `Informe Imprimible #${repViewMatch[1]}`;
  const repMatch = pathname.match(/^\/reports\/([^/]+)$/);
  if (repMatch) return `Reporte #${repMatch[1]}`;
  if (pathname === '/vulnerabilities') return 'Vulnerabilidades';
  return 'Página anterior';
}

function readTrail(): TrailEntry[] {
  try {
    const raw = sessionStorage.getItem(NAV_TRAIL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeTrail(trail: TrailEntry[]): void {
  try {
    sessionStorage.setItem(NAV_TRAIL_KEY, JSON.stringify(trail.slice(-12)));
  } catch {
    // ignore
  }
}

const Layout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const user = getStoredAuthUser();
  const role = user?.role?.trim().toLowerCase() ?? '';
  const isUser = role.startsWith('user');
  const [userOrgName, setUserOrgName] = useState(localStorage.getItem('userOrgName') || '');
  const [trail, setTrail] = useState<TrailEntry[]>(() => readTrail());

  useEffect(() => {
    const handleStorage = () => setUserOrgName(localStorage.getItem('userOrgName') || '');
    window.addEventListener('userOrgNameChanged', handleStorage);
    return () => window.removeEventListener('userOrgNameChanged', handleStorage);
  }, []);

  // Registrar el historial interno de navegación para mantener siempre el botón contextual "Volver a ..."
  useEffect(() => {
    const fullPath = `${location.pathname}${location.search}`;
    const currentEntry: TrailEntry = {
      fullPath,
      pathname: location.pathname,
      label: getRouteLabel(location.pathname),
    };

    const currentTrail = readTrail();
    const last = currentTrail[currentTrail.length - 1];

    if (last && last.fullPath === fullPath) {
      setTrail(currentTrail);
      return;
    }

    // Si estamos regresando exactamente al penúltimo elemento (ej. botón atrás del navegador o Volver), recortar la pila
    if (currentTrail.length >= 2 && currentTrail[currentTrail.length - 2].fullPath === fullPath) {
      const popped = currentTrail.slice(0, -1);
      writeTrail(popped);
      setTrail(popped);
      return;
    }

    // Si el usuario entra directo al Home desde el menú lateral sin venir de un flujo profundo, reiniciar rastro
    const nextTrail = [...currentTrail, currentEntry].slice(-12);
    writeTrail(nextTrail);
    setTrail(nextTrail);
  }, [location.pathname, location.search]);

  const previousEntry = trail.length >= 2 ? trail[trail.length - 2] : null;
  const currentEntry = trail.length >= 1 ? trail[trail.length - 1] : null;

  const handleGoBack = () => {
    if (!previousEntry) return;
    requestNavigationLeave(() => {
      const nextTrail = trail.slice(0, -1);
      writeTrail(nextTrail);
      setTrail(nextTrail);
      navigate(previousEntry.fullPath);
    });
  };

  const welcome =
    user?.name != null && user.name.trim() !== ''
      ? `Hola, ${user.name.trim()} · ${roleLabel[role] ?? 'Cuenta'} ${userOrgName && isUser ? `· ${userOrgName}` : ''}`
      : `Bienvenido · ${roleLabel[role] ?? 'Sesión activa'}`;

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar />
      <div className="app-main-shell" style={{ flex: 1, marginLeft: 220, minHeight: '100vh', padding: '20px 28px 28px' }}>
        <header
          className="app-topbar"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 16,
            paddingBottom: 12,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {previousEntry && (
              <button
                type="button"
                className="btn"
                onClick={handleGoBack}
                style={{
                  padding: '6px 12px',
                  fontSize: 13,
                  fontWeight: 600,
                }}
                title={`Regresar a ${previousEntry.label}`}
              >
                &larr; Volver a {previousEntry.label}
              </button>
            )}
            {previousEntry && currentEntry && (
              <div style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>{previousEntry.label}</span>
                <span>/</span>
                <strong style={{ color: 'var(--text-primary)' }}>{currentEntry.label}</strong>
              </div>
            )}
          </div>
          <div style={{ color: 'var(--muted)', fontWeight: 500, marginLeft: 'auto' }}>{welcome}</div>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
};

export default Layout;
