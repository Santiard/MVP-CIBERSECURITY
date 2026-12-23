import React from 'react';
import { Link } from 'react-router-dom';
import Layout from '../src/components/Layout';
import '../src/styles/theme.css';
import { getCurrentRole, getStoredAuthUser } from '../src/utils/auth';

type HomeGuideCard = {
  eyebrow: string;
  title: string;
  body: string;
  accent?: string;
};

type HomeStepItem = {
  num: string;
  title: string;
  description: string;
};

const HomePage: React.FC = () => {
  const role = (getCurrentRole() || '').toLowerCase();
  const user = getStoredAuthUser();
  const displayName = user?.name?.trim() || '';

  const isAdmin = role === 'admin';
  const isEvaluator = role === 'evaluator';
  const isUserLow = role === 'user_nivel_bajo' || role === 'user';
  const isUserMid = role === 'user_nivel_medio';
  const isUserHigh = role === 'user_nivel_alto';
  const isOrgUser = isUserLow || isUserMid || isUserHigh;

  const nextPath = isAdmin ? '/dashboard' : isEvaluator ? '/organizations' : '/evaluations';

  // Configuración dinámica del contenido del Home según el perfil del usuario
  let heroEyebrow = 'Plataforma de Evaluación';
  let heroTitle = 'RAY: Cyber-Madurez Core';
  let heroSubtitle =
    'El puente entre la teoría y la acción: lleva la ciberseguridad de tu organización al siguiente nivel con metodologías estandarizadas.';
  let ctaLabel = 'Comenzar ya';
  let cards: HomeGuideCard[] = [];
  let stepsHeading = '¿Qué obtendrás al realizar la evaluación?';
  let steps: HomeStepItem[] = [];

  if (isUserLow) {
    heroEyebrow = 'Portal del Colaborador · Cuestionario Asignado';
    heroTitle = displayName ? `Hola, ${displayName}` : 'Bienvenido a tu Espacio de Evaluación';
    heroSubtitle =
      'Tu empresa te ha enviado un cuestionario de buenas prácticas en seguridad de la información. Tus respuestas ayudan a cuidar los equipos, correos y datos con los que trabajas todos los días.';
    ctaLabel = 'Ir a Mis Evaluaciones';
    cards = [
      {
        eyebrow: '¿Qué es este cuestionario?',
        title: 'Una encuesta interna enviada por tu empresa',
        body: 'Este formulario fue asignado por tu organización para conocer cómo se manejan en el día a día aspectos sencillos como el uso de contraseñas, correos sospechosos, bloqueo de pantalla y cuidado de archivos. No es un examen ni una calificación personal: busca detectar en qué puede apoyarte y capacitar mejor tu empresa.',
        accent: 'var(--blue-500)',
      },
      {
        eyebrow: '¿Qué puedes hacer aquí?',
        title: 'Responder a tu ritmo y entregar de forma segura',
        body: 'En la sección "Mis Evaluaciones" encontrarás el formulario pendiente que te asignaron. Solo debes seleccionar un valor del 1 al 5 según tu experiencia diaria y, cuando marques un valor diferente a 5, escribir brevemente el motivo para ayudar al equipo evaluador a entender la situación.',
        accent: 'var(--success)',
      },
    ];
    stepsHeading = 'Cómo completar tu cuestionario en 3 pasos';
    steps = [
      {
        num: '1',
        title: 'Abre tu evaluación pendiente',
        description:
          'Entra en "Mis Evaluaciones" desde el menú lateral o el botón superior y haz clic en "Responder".',
      },
      {
        num: '2',
        title: 'Califica del 1 al 5 y justifica cuando sea menor a 5',
        description:
          'Si marcas 1, 2, 3 o 4 en una pregunta, el campo de texto se resaltará para que cuentes brevemente por qué elegiste esa respuesta. Puedes guardar tu borrador y continuar después.',
      },
      {
        num: '3',
        title: 'Finaliza y entrega de forma confidencial',
        description:
          'Al completar todas las preguntas al 100%, haz clic en "Finalizar y Enviar Evaluación". Tu formulario quedará cerrado y solo el evaluador asignado a tu empresa consolidará los resultados.',
      },
    ];
  } else if (isUserMid) {
    heroEyebrow = 'Portal Técnico / TI · Cuestionario Asignado';
    heroTitle = displayName ? `Hola, ${displayName}` : 'Evaluación Técnica de Seguridad';
    heroSubtitle =
      'Tu organización te ha asignado el cuestionario técnico para levantar el estado real de los controles de infraestructura, accesos, respaldos, redes y gestión de parches.';
    ctaLabel = 'Ir a Mis Evaluaciones';
    cards = [
      {
        eyebrow: 'Tu rol en esta evaluación',
        title: 'Documentar la operación técnica real de la empresa',
        body: 'Este formulario fue enviado por tu organización y supervisado por el evaluador asignado. Su objetivo es reflejar con precisión técnica cómo operan hoy los sistemas (autenticación MFA, backups, segmentación, monitoreo, parches y manejo de incidentes) para priorizar mejoras reales.',
        accent: 'var(--blue-500)',
      },
      {
        eyebrow: 'Cómo diligenciar el formulario',
        title: 'Calificación operativa y explicación de brechas',
        body: 'Ingresa a "Mis Evaluaciones" y responde cada control del 1 al 5 con base en la evidencia actual. Cuando el valor sea inferior a 5, describe brevemente la brecha técnica o limitación en el campo resaltado obligatorio. Puedes guardar borradores parciales antes de finalizar.',
        accent: 'var(--success)',
      },
    ];
    stepsHeading = 'Flujo de trabajo para tu evaluación técnica';
    steps = [
      {
        num: '1',
        title: 'Accede a tu cuestionario técnico',
        description:
          'Dirígete a "Mis Evaluaciones" y abre la evaluación en estado Pendiente o En progreso.',
      },
      {
        num: '2',
        title: 'Registra valoraciones y observaciones técnicas',
        description:
          'Cada respuesta menor a 5 solicita una breve explicación obligatoria para que el evaluador documente la causa raíz técnica.',
      },
      {
        num: '3',
        title: 'Entrega confidencial al evaluador',
        description:
          'Al finalizar el 100%, el cuestionario se bloquea automáticamente y se envía de forma confidencial al evaluador para su consolidación e informe oficial.',
      },
    ];
  } else if (isUserHigh) {
    heroEyebrow = 'Portal Directivo · Evaluación Estratégica';
    heroTitle = displayName ? `Hola, ${displayName}` : 'Evaluación Estratégica de Gobierno y Riesgos';
    heroSubtitle =
      'Tu organización te ha asignado el cuestionario directivo para evaluar gobierno de seguridad, cumplimiento normativo, gestión de riesgos y continuidad del negocio.';
    ctaLabel = 'Ir a Mis Evaluaciones';
    cards = [
      {
        eyebrow: 'Propósito de esta evaluación',
        title: 'Visión ejecutiva para el diagnóstico organizacional',
        body: 'Este cuestionario recoge la perspectiva de la Alta Dirección sobre políticas, presupuesto, responsabilidades, cumplimiento regulatorio y gestión de riesgos. El evaluador contrastará estas respuestas con la operación técnica y de colaboradores para entregar un informe ejecutivo consolidado.',
        accent: 'var(--blue-500)',
      },
      {
        eyebrow: 'Confidencialidad y entrega de resultados',
        title: 'Informe final consolidado por el evaluador',
        body: 'Una vez completes el 100% del cuestionario (justificando brevemente cualquier ítem con calificación menor a 5), tus respuestas se cerrarán de forma confidencial. El evaluador generará el informe ejecutivo oficial y el tablero de brechas para la revisión por la Dirección.',
        accent: 'var(--muted)',
      },
    ];
    stepsHeading = 'Pasos para completar tu evaluación directiva';
    steps = [
      {
        num: '1',
        title: 'Ingresa a Mis Evaluaciones',
        description:
          'Abre el Formulario Estratégico asignado a tu perfil directivo desde la barra lateral o el botón superior.',
      },
      {
        num: '2',
        title: 'Evalúa y justifica las brechas detectadas',
        description:
          'Califica cada control del 1 al 5. Si el valor es diferente a 5, registra una breve explicación del estado actual en el campo resaltado.',
      },
      {
        num: '3',
        title: 'Cierre y consolidación 360°',
        description:
          'Al finalizar al 100%, tu evaluación queda entregada para que el evaluador emita el informe oficial RAY para la toma de decisiones.',
      },
    ];
  } else if (isEvaluator) {
    heroEyebrow = 'Panel del Evaluador · Auditoría SGSI';
    heroTitle = 'RAY: Cyber-Madurez Core';
    heroSubtitle =
      'Supervisa las organizaciones asignadas, distribuye formularios a sus colaboradores, audita controles ISO/IEC 27001:2022 y genera informes ejecutivos oficiales RAY.';
    ctaLabel = 'Ir a Mis Organizaciones';
    cards = [
      {
        eyebrow: 'Gestión de Auditorías',
        title: 'Supervisión integral por organización y nivel',
        body: 'Desde este entorno puedes asignar cuestionarios (General, Técnico y Estratégico) a los usuarios de tus empresas asignadas, monitorear en tiempo real el porcentaje de avance y consultar el Overview de solo lectura una vez finalizadas.',
        accent: 'var(--blue-500)',
      },
      {
        eyebrow: 'Analítica e Informes Oficiales',
        title: 'Power BI ISO 27001 y exportación PDF brandeada',
        body: 'Explora los resultados individuales o consolidados 360° por empresa en el Dashboard Power BI (Anexo A, Radar NIST CSF, Tríada CIA, Espejo de Percepción Dirección vs. TI y Vectores OSINT) y exporta el informe corporativo oficial de RAY.',
        accent: 'var(--muted)',
      },
    ];
    stepsHeading = 'Capacidades principales del Evaluador';
    steps = [
      {
        num: '1',
        title: 'Asignación a usuarios por nivel',
        description:
          'Asigna cada cuestionario al rol correspondiente (Operativo, TI o Dirección) desde la sección de Asignaciones.',
      },
      {
        num: '2',
        title: 'Acompañamiento y auditoría',
        description:
          'Responde o audita evaluaciones pendientes/en progreso y consulta el Overview bloqueado de evaluaciones finalizadas.',
      },
      {
        num: '3',
        title: 'Resultados Power BI e Informes PDF Oficiales',
        description:
          'Genera reportes ejecutivos confidenciales listos para presentar ante la Alta Dirección de la organización evaluada.',
      },
    ];
  } else {
    // Administrador
    heroEyebrow = 'Administración General · Plataforma SGSI';
    heroTitle = 'RAY: Cyber-Madurez Core';
    heroSubtitle =
      'El puente entre la teoría y la acción: lleva la ciberseguridad de tu organización al siguiente nivel con metodologías estandarizadas.';
    ctaLabel = 'Ir al Dashboard';
    cards = [
      {
        eyebrow: '¿Qué es esta aplicación?',
        title: 'Un marco estratégico basado en estándares internacionales',
        body: 'Esta aplicación materializa un marco estratégico fundamentado en los lineamientos de la familia de normas ISO/IEC 27000. Su propósito es ofrecer a las organizaciones una metodología clara que integre criterios de madurez y un modelo de puntuación automatizado para medir la seguridad de sus sistemas de información, adaptado a la realidad de las PyMEs.',
        accent: 'var(--blue-500)',
      },
      {
        eyebrow: 'El Problema que Resuelve',
        title: 'Pasa de la incertidumbre a la toma de decisiones informada',
        body: 'Muchas empresas invierten esfuerzos y recursos en medidas de ciberseguridad, pero carecen de indicadores objetivos y resultados visuales que orienten sus decisiones. Nuestra plataforma proporciona mecanismos estructurados para medir la madurez y emitir informes ejecutivos claros sin depender de procesos prohibitivos.',
        accent: 'var(--muted)',
      },
    ];
    stepsHeading = 'Capacidades de la plataforma';
    steps = [
      {
        num: '1',
        title: 'Diagnóstico Automatizado',
        description:
          'Gestiona dimensiones ISO, controles, banco de preguntas y cuestionarios estructurados con cálculo automático de madurez ponderada.',
      },
      {
        num: '2',
        title: 'Tableros Interactivos (Power BI)',
        description:
          'Visualiza la postura de seguridad por empresa o evaluación con filtros cruzados, Radar NIST CSF, Anexo A, Tríada CIA y Espejo de Percepción.',
      },
      {
        num: '3',
        title: 'Informes Oficiales RAY (PDF)',
        description:
          'Genera documentos editoriales corporativos con portada, hoja de ruta de remediación, anexo técnico de evidencias y glosario con enlaces oficiales.',
      },
      {
        num: '4',
        title: 'Control de Roles y Confidencialidad',
        description:
          'Separa el diligenciamiento por niveles organizacionales del análisis confidencial reservado a evaluadores y administradores.',
      },
    ];
  }

  return (
    <Layout>
      <div style={{ maxWidth: 1360, margin: '0 auto', padding: '24px 36px 48px', color: 'var(--text-primary)' }}>
        {/* Encabezado adaptado al rol */}
        <div style={{ textAlign: 'center', marginBottom: 40, marginTop: 8 }}>
          <div
            style={{
              display: 'inline-block',
              color: 'var(--heading-accent)',
              fontSize: 13,
              fontWeight: 800,
              marginBottom: 14,
              letterSpacing: '1px',
              textTransform: 'uppercase',
            }}
          >
            {heroEyebrow}
          </div>
          <h1
            style={{
              fontSize: 'clamp(2rem, 3.6vw, 2.85rem)',
              fontWeight: 800,
              color: 'var(--heading-primary)',
              margin: '0 0 16px',
              letterSpacing: '-0.5px',
            }}
          >
            {heroTitle}
          </h1>
          <p style={{ fontSize: '1.1rem', color: 'var(--muted)', maxWidth: 780, margin: '0 auto', lineHeight: 1.6 }}>
            {heroSubtitle}
          </p>
          <div style={{ marginTop: 28 }}>
            <Link
              to={nextPath}
              className="btn btn-primary"
              style={{
                padding: '13px 30px',
                fontSize: 15.5,
                fontWeight: 700,
                textDecoration: 'none',
                borderRadius: 8,
                boxShadow: 'var(--shadow-md)',
                display: 'inline-block',
              }}
            >
              {ctaLabel}
            </Link>
          </div>
        </div>

        {/* Tarjetas informativas principales */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 24,
            marginBottom: 40,
          }}
        >
          {cards.map((c) => (
            <div
              key={c.title}
              className="card"
              style={{ padding: 28, borderLeft: `4px solid ${c.accent || 'var(--blue-500)'}` }}
            >
              <h2 style={{ fontSize: '1rem', color: 'var(--heading-accent)', margin: '0 0 6px', fontWeight: 700 }}>
                {c.eyebrow}
              </h2>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 12px' }}>
                {c.title}
              </h3>
              <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.65 }}>
                {c.body}
              </p>
            </div>
          ))}
        </div>

        {/* Pasos / Funcionalidades adaptadas */}
        <div style={{ marginBottom: 48 }}>
          <h2
            style={{
              fontSize: '1.55rem',
              fontWeight: 800,
              color: 'var(--heading-primary)',
              textAlign: 'center',
              margin: '0 0 24px',
            }}
          >
            {stepsHeading}
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isOrgUser
                ? 'repeat(auto-fit, minmax(260px, 1fr))'
                : 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 20,
            }}
          >
            {steps.map((s) => (
              <div
                key={s.num}
                className="card"
                style={{ padding: 24, display: 'flex', flexDirection: 'row', alignItems: 'flex-start', gap: 18 }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    flexShrink: 0,
                    borderRadius: 12,
                    background: 'var(--badge-soft-bg)',
                    color: 'var(--badge-soft-text)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 22,
                    fontWeight: 800,
                  }}
                >
                  {s.num}
                </div>
                <div>
                  <h4 style={{ margin: '0 0 6px', fontSize: '1.1rem', color: 'var(--text-primary)' }}>{s.title}</h4>
                  <p style={{ margin: 0, fontSize: '0.96rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                    {s.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pie institucional */}
        <div
          style={{
            borderTop: '1px solid var(--border)',
            paddingTop: 22,
            textAlign: 'center',
            color: 'var(--muted)',
            fontSize: '0.85rem',
          }}
        >
          <p style={{ margin: '0 0 6px' }}>
            <strong style={{ color: 'var(--text-primary)' }}>RAY: Cyber-Madurez Core</strong> — Plataforma de Evaluación en Ciberseguridad
          </p>
          {!isOrgUser && (
            <p style={{ margin: '0 0 6px' }}>
              Desarrollado y operado por el equipo de RAY: Miguel Fabian Robles Angarita, Jesús Santiago Ardila Gómez y Yostin Orlando Lopez Berrio.
            </p>
          )}
          <p style={{ margin: 0, fontSize: '0.78rem' }}>
            © {new Date().getFullYear()} RAY · Todos los derechos reservados.
          </p>
        </div>
      </div>
    </Layout>
  );
};

export default HomePage;
