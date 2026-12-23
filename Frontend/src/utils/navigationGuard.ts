/**
 * Guardia liviana de navegación interna para proteger formularios activos
 * (como EvaluationWorkflowPage) con BrowserRouter sin reescribir las rutas.
 */

type GuardHandler = (proceed: () => void) => void;

let activeGuard: GuardHandler | null = null;

export function registerNavigationGuard(handler: GuardHandler | null): void {
  activeGuard = handler;
}

export function requestNavigationLeave(proceed: () => void): void {
  if (activeGuard) {
    activeGuard(proceed);
    return;
  }
  proceed();
}
