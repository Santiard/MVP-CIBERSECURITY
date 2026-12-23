import React from 'react';
import rayLogo from '../images/logoRAY.svg';
import type {
  EnrichedQuestionAnswer,
  IsoAnnexCategory,
  NistFunction,
  OrgLevelTier,
  ReportDetail,
} from '../services/reportApi';

// ── Referencias oficiales con hipervínculos clicables (activos en web y PDF) ──

const DOC_REFS = {
  iso27001: 'https://www.iso.org/standard/82875.html',
  iso27002: 'https://www.iso.org/standard/75652.html',
  iso27004: 'https://www.iso.org/standard/64120.html',
  nistCsf: 'https://www.nist.gov/cyberframework',
  ciaTriad: 'https://csrc.nist.gov/glossary/term/cia',
  infoSec: 'https://csrc.nist.gov/glossary/term/information_security',
  osint: 'https://osintframework.com/',
  cve: 'https://www.cve.org/',
  nvd: 'https://nvd.nist.gov/',
} as const;

const DocRefLink: React.FC<{ href: string; children: React.ReactNode; title?: string }> = ({
  href,
  children,
  title,
}) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="ray-doc-link"
    title={title || `Consultar referencia oficial: ${href}`}
  >
    {children}
  </a>
);

// ── Utilidades de color y diagnóstico formal ──────────────────────────────────

function semanticColor(score: number): string {
  if (score >= 80) return '#15803D';
  if (score >= 60) return '#1D4ED8';
  if (score >= 40) return '#B45309';
  return '#B91C1C';
}

function semanticBg(score: number): string {
  if (score >= 80) return '#DCFCE7';
  if (score >= 60) return '#DBEAFE';
  if (score >= 40) return '#FEF3C7';
  return '#FEE2E2';
}

function statusVerdict(score: number): string {
  if (score >= 80) return 'Óptimo';
  if (score >= 60) return 'Satisfactorio';
  if (score >= 40) return 'En Brecha';
  return 'Crítico';
}

function executiveNarrative(orgName: string, score: number, answered: number, total: number): string {
  const coverage = total > 0 ? Math.round((answered / total) * 100) : 0;
  if (score >= 80) {
    return `${orgName} evidencia una postura de seguridad consolidada (${score}% de madurez ponderada sobre una cobertura del ${coverage}% de los controles evaluados). Los mecanismos preventivos, de monitoreo y de gobierno se encuentran formalizados y alineados con los requisitos de ISO/IEC 27001:2022. Se recomienda sostener auditorías periódicas y optimización continua.`;
  }
  if (score >= 60) {
    return `${orgName} presenta un nivel de madurez definido (${score}% ponderado sobre ${answered} de ${total} controles evaluados). Existen controles estructurados en operación, pero persisten brechas específicas frente a la meta objetivo del 80% exigida para un SGSI maduro. Se recomienda ejecutar el plan de remediación priorizado en los próximos 90 días.`;
  }
  if (score >= 40) {
    return `${orgName} registra un nivel de madurez básico/gestionado parcialmente (${score}% ponderado sobre ${answered} de ${total} controles). Aunque existen prácticas parciales, las brechas en controles críticos representan una exposición material ante incidentes de seguridad y vectores OSINT. Se requiere intervención prioritaria de la Dirección y TI.`;
  }
  return `${orgName} se encuentra en un estado inicial de madurez (${score}% ponderado). Los controles fundamentales de seguridad de la información presentan vacíos críticos que exponen la confidencialidad, integridad y disponibilidad de los activos organizacionales. Se recomienda activar un plan de choque inmediato bajo liderazgo de la Alta Dirección.`;
}

const MATURITY_SCALE = [
  { level: 'Nivel 5 · Optimizado', range: '85% – 100%', min: 85, max: 100, desc: 'Controles maduros, medidos continuamente y con mejora proactiva.' },
  { level: 'Nivel 4 · Gestionado', range: '70% – 84%', min: 70, max: 84, desc: 'Controles implementados, verificados y con métricas de eficacia.' },
  { level: 'Nivel 3 · Definido', range: '55% – 69%', min: 55, max: 69, desc: 'Procesos y controles documentados, con brechas puntuales en ejecución.' },
  { level: 'Nivel 2 · En Desarrollo', range: '35% – 54%', min: 35, max: 54, desc: 'Controles informales o parciales; dependencia alta de personas.' },
  { level: 'Nivel 1 · Inicial / Ad-hoc', range: '0% – 34%', min: 0, max: 34, desc: 'Controles ausentes o reactivos; exposición crítica ante amenazas.' },
];

// ── Primitivas Editoriales Reutilizables ──────────────────────────────────────

const ChapterHeading: React.FC<{ num: string; title: string; subtitle?: string }> = ({ num, title, subtitle }) => (
  <div style={{ marginBottom: 12, breakAfter: 'avoid', pageBreakAfter: 'avoid' }}>
    <div className="ray-doc-chapter-head" style={{ marginBottom: subtitle ? 4 : 10 }}>
      <span className="ray-doc-chapter-num">{num}</span>
      <h2 className="ray-doc-chapter-title">{title}</h2>
    </div>
    {subtitle && (
      <p style={{ margin: '0 0 8px 0', fontSize: 10.5, color: '#475569' }}>
        {subtitle}
      </p>
    )}
  </div>
);

const MaturityDonutSvg: React.FC<{ score: number; color: string }> = ({ score, color }) => {
  const r = 42;
  const circ = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, score)) / 100) * circ;
  return (
    <svg width="108" height="108" viewBox="0 0 108 108" style={{ display: 'block', flexShrink: 0 }}>
      <circle cx="54" cy="54" r={r} fill="none" stroke="#E2E8F0" strokeWidth="10" />
      <circle
        cx="54"
        cy="54"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeDasharray={`${dash} ${circ}`}
        strokeLinecap="round"
        transform="rotate(-90 54 54)"
      />
      <text x="54" y="51" textAnchor="middle" fontSize="22" fontWeight="800" fill={color} style={{ fontFamily: 'inherit' }}>
        {score}%
      </text>
      <text x="54" y="66" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#64748B" style={{ fontFamily: 'inherit', letterSpacing: 0.5 }}>
        MADUREZ SGSI
      </text>
    </svg>
  );
};

const HorizontalBarChartSvg: React.FC<{
  items: { label: string; value: number; meta?: string }[];
}> = ({ items }) => {
  if (items.length === 0) return null;
  const BAR_H = 18;
  const GAP = 8;
  const LABEL_W = 225;
  const BAR_MAX = 310;
  const VAL_W = 55;
  const TOP_PAD = 18;
  const totalW = LABEL_W + BAR_MAX + VAL_W + 10;
  const totalH = TOP_PAD + items.length * (BAR_H + GAP) + 8;
  const targetX = LABEL_W + Math.round(0.8 * BAR_MAX);

  return (
    <svg viewBox={`0 0 ${totalW} ${totalH}`} style={{ width: '100%', display: 'block' }}>
      {/* Línea de referencia Meta ISO 80% */}
      <line
        x1={targetX}
        y1={TOP_PAD - 6}
        x2={targetX}
        y2={totalH - 4}
        stroke="#0B3D91"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
      <text x={targetX} y={10} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#0B3D91">
        Meta ISO 80%
      </text>

      {items.map((item, idx) => {
        const y = TOP_PAD + idx * (BAR_H + GAP);
        const bw = Math.round((Math.max(0, Math.min(100, item.value)) / 100) * BAR_MAX);
        const col = semanticColor(item.value);
        const shortLabel = item.label.length > 36 ? item.label.slice(0, 34) + '…' : item.label;
        return (
          <g key={`${item.label}-${idx}`}>
            <text x={LABEL_W - 8} y={y + BAR_H / 2 + 3.5} textAnchor="end" fontSize="9.5" fontWeight="600" fill="#1E293B">
              {shortLabel}
            </text>
            <rect x={LABEL_W} y={y + 2} width={BAR_MAX} height={BAR_H - 4} rx={2} fill="#E2E8F0" />
            <rect x={LABEL_W} y={y + 2} width={bw} height={BAR_H - 4} rx={2} fill={col} />
            <text x={LABEL_W + BAR_MAX + 8} y={y + BAR_H / 2 + 3.5} fontSize="10" fontWeight="800" fill={col}>
              {item.value}%
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const NistRadarDocSvg: React.FC<{ data: { func: NistFunction; score: number }[] }> = ({ data }) => {
  const size = 240;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 78;
  const levels = [20, 40, 60, 80, 100];

  const poly = (vals: number[]) =>
    vals
      .map((pct, i) => {
        const angle = (Math.PI * 2 * i) / data.length - Math.PI / 2;
        const r = (pct / 100) * radius;
        return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
      })
      .join(' ');

  return (
    <svg viewBox={`0 0 ${size} ${size}`} style={{ width: '100%', maxWidth: 230, display: 'block', margin: '0 auto', overflow: 'visible' }}>
      {levels.map((lvl) => (
        <polygon
          key={lvl}
          points={poly(data.map(() => lvl))}
          fill="none"
          stroke={lvl === 80 ? '#94A3B8' : '#E2E8F0'}
          strokeWidth={lvl === 80 ? 1.2 : 0.8}
          strokeDasharray={lvl === 80 ? '3 2' : undefined}
        />
      ))}
      {data.map((d, i) => {
        const angle = (Math.PI * 2 * i) / data.length - Math.PI / 2;
        const x2 = cx + radius * Math.cos(angle);
        const y2 = cy + radius * Math.sin(angle);
        const lx = cx + (radius + 24) * Math.cos(angle);
        const ly = cy + (radius + 18) * Math.sin(angle);
        const col = semanticColor(d.score);
        return (
          <g key={d.func}>
            <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#CBD5E1" strokeWidth="0.8" />
            <text x={lx} y={ly - 2} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0F172A">
              {d.func}
            </text>
            <text x={lx} y={ly + 9} textAnchor="middle" fontSize="9.5" fontWeight="800" fill={col}>
              {d.score}%
            </text>
          </g>
        );
      })}
      <polygon points={poly(data.map(() => 80))} fill="rgba(21,128,61,0.06)" stroke="#15803D" strokeWidth="1" strokeDasharray="3 2" />
      <polygon points={poly(data.map((d) => d.score))} fill="rgba(11,61,145,0.2)" stroke="#0B3D91" strokeWidth="2" />
      {data.map((d, i) => {
        const angle = (Math.PI * 2 * i) / data.length - Math.PI / 2;
        const r = (d.score / 100) * radius;
        return (
          <circle
            key={d.func}
            cx={cx + r * Math.cos(angle)}
            cy={cy + r * Math.sin(angle)}
            r={3.2}
            fill={semanticColor(d.score)}
            stroke="#FFFFFF"
            strokeWidth={1.2}
          />
        );
      })}
    </svg>
  );
};

// ── Portada Corporativa Full-Bleed RAY (Página 1) ─────────────────────────────

type CoverKpi = { label: string; value: string; accent?: string };

const RayCoverPage: React.FC<{
  reportTitle: string;
  reportTypeLabel: string;
  orgName: string;
  scopeLabel: string;
  evaluatorName: string;
  evaluationDate: string;
  documentCode: string;
  kpis: CoverKpi[];
}> = ({
  reportTitle,
  reportTypeLabel,
  orgName,
  scopeLabel,
  evaluatorName,
  evaluationDate,
  documentCode,
  kpis,
}) => {
  const issuedDate = new Date().toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <section className="ray-doc-cover">
      {/* Cabecera arquitectónica superior full-bleed */}
      <div
        style={{
          background: 'linear-gradient(135deg, #031029 0%, #072255 58%, #0B3D91 100%)',
          color: '#FFFFFF',
          padding: '18mm 16mm 14mm 16mm',
          borderBottom: '5px solid #0284C7',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Motivo geométrico corporativo sutil */}
        <svg
          width="240"
          height="180"
          viewBox="0 0 240 180"
          style={{ position: 'absolute', right: 0, top: 0, opacity: 0.12, pointerEvents: 'none' }}
        >
          <path d="M40 0 L240 0 L240 180 Z" fill="#38BDF8" />
          <path d="M110 0 L240 0 L240 130 Z" fill="#FFFFFF" />
        </svg>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 66,
                height: 66,
                background: '#FFFFFF',
                borderRadius: 10,
                padding: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 6px 18px rgba(0,0,0,0.28)',
              }}
            >
              <img src={rayLogo} alt="Logo RAY" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: 1.5, lineHeight: 1.1 }}>
                RAY
              </div>
              <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 1.4, color: '#7DD3FC', textTransform: 'uppercase', marginTop: 2 }}>
                CYBER-MADUREZ CORE
              </div>
              <div style={{ fontSize: 9.5, color: 'rgba(255,255,255,0.78)', marginTop: 3 }}>
                Plataforma de Auditoría y Gobierno SGSI
              </div>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                display: 'inline-block',
                padding: '4px 10px',
                background: 'rgba(220,38,38,0.22)',
                border: '1px solid rgba(252,165,165,0.65)',
                color: '#FECACA',
                fontSize: 9,
                fontWeight: 800,
                letterSpacing: 1.1,
                textTransform: 'uppercase',
              }}
            >
              CONFIDENCIAL · USO EJECUTIVO
            </div>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#E0F2FE', marginTop: 7 }}>
              Código: {documentCode}
            </div>
            <div style={{ fontSize: 9.5, color: 'rgba(255,255,255,0.75)', marginTop: 2 }}>
              Versión 1.0 · Emisión {issuedDate}
            </div>
          </div>
        </div>
      </div>

      {/* Cuerpo central editorial de la portada */}
      <div style={{ padding: '16mm 16mm 10mm 16mm', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div
          style={{
            fontSize: 10.5,
            fontWeight: 800,
            letterSpacing: 1.6,
            color: '#0B3D91',
            textTransform: 'uppercase',
            marginBottom: 10,
          }}
        >
          {reportTypeLabel}
        </div>

        <h1
          style={{
            margin: '0 0 12px 0',
            fontSize: 30,
            fontWeight: 900,
            color: '#031029',
            lineHeight: 1.15,
            letterSpacing: '-0.02em',
          }}
        >
          {reportTitle}
        </h1>

        <p style={{ margin: '0 0 18px 0', fontSize: 12.5, color: '#475569', maxWidth: 780, lineHeight: 1.55 }}>
          Evaluación técnica y ejecutiva del estado de madurez de controles de seguridad de la información,
          alineada con{' '}
          <DocRefLink href={DOC_REFS.iso27001} title="Ver norma oficial ISO/IEC 27001:2022 en iso.org">ISO/IEC 27001:2022</DocRefLink>,{' '}
          <DocRefLink href={DOC_REFS.iso27002} title="Ver norma oficial ISO/IEC 27002:2022 en iso.org">ISO/IEC 27002:2022</DocRefLink>,{' '}
          <DocRefLink href={DOC_REFS.iso27004} title="Ver norma oficial ISO/IEC 27004:2016 en iso.org">ISO/IEC 27004:2016</DocRefLink>,{' '}
          <DocRefLink href={DOC_REFS.nistCsf} title="Ver marco oficial NIST Cybersecurity Framework 2.0">NIST CSF 2.0</DocRefLink>{' '}
          y vectores de exposición{' '}
          <DocRefLink href={DOC_REFS.osint} title="Ver referencia OSINT Framework">OSINT</DocRefLink>.
        </p>

        <div style={{ width: 64, height: 4, background: '#0B3D91', marginBottom: 24 }} />

        {/* Bloque destacado de cliente */}
        <div
          style={{
            background: '#F8FAFC',
            borderLeft: '5px solid #0B3D91',
            borderTop: '1px solid #E2E8F0',
            borderRight: '1px solid #E2E8F0',
            borderBottom: '1px solid #E2E8F0',
            padding: '16px 20px',
            marginBottom: 24,
          }}
        >
          <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: 1 }}>
            Preparado exclusivamente para
          </div>
          <div style={{ fontSize: 23, fontWeight: 900, color: '#031029', marginTop: 4 }}>
            {orgName}
          </div>
          <div style={{ fontSize: 11.5, color: '#334155', marginTop: 6 }}>
            <strong>Alcance del Diagnóstico:</strong> {scopeLabel}
          </div>
        </div>

        {/* Banda de indicadores ejecutivos clave en portada */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${kpis.length}, 1fr)`,
            borderTop: '2px solid #031029',
            borderBottom: '1px solid #CBD5E1',
            background: '#FFFFFF',
          }}
        >
          {kpis.map((kpi, idx) => (
            <div
              key={kpi.label}
              style={{
                padding: '14px 12px',
                borderLeft: idx === 0 ? 'none' : '1px solid #E2E8F0',
              }}
            >
              <div style={{ fontSize: 9, fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                {kpi.label}
              </div>
              <div style={{ fontSize: 18, fontWeight: 900, color: kpi.accent || '#031029', marginTop: 4, lineHeight: 1.2 }}>
                {kpi.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Control Documental anclado al pie de portada */}
      <div style={{ padding: '0 16mm 14mm 16mm' }}>
        <div style={{ fontSize: 9.5, fontWeight: 800, color: '#031029', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>
          Control Documental y Trazabilidad de Emisión
        </div>
        <table className="ray-doc-table" style={{ fontSize: 10 }}>
          <tbody>
            <tr>
              <td style={{ background: '#F1F5F9', fontWeight: 700, width: '24%', border: '1px solid #CBD5E1' }}>Código de Documento</td>
              <td style={{ border: '1px solid #CBD5E1', width: '26%' }}>{documentCode}</td>
              <td style={{ background: '#F1F5F9', fontWeight: 700, width: '24%', border: '1px solid #CBD5E1' }}>Auditor Responsable</td>
              <td style={{ border: '1px solid #CBD5E1', width: '26%' }}>{evaluatorName}</td>
            </tr>
            <tr>
              <td style={{ background: '#F1F5F9', fontWeight: 700, border: '1px solid #CBD5E1' }}>Fecha de Evaluación</td>
              <td style={{ border: '1px solid #CBD5E1' }}>{evaluationDate}</td>
              <td style={{ background: '#F1F5F9', fontWeight: 700, border: '1px solid #CBD5E1' }}>Fecha de Emisión PDF</td>
              <td style={{ border: '1px solid #CBD5E1' }}>{issuedDate}</td>
            </tr>
            <tr>
              <td style={{ background: '#F1F5F9', fontWeight: 700, border: '1px solid #CBD5E1' }}>Clasificación</td>
              <td style={{ border: '1px solid #CBD5E1', fontWeight: 700, color: '#991B1B' }}>Confidencial — Alta Dirección / SGSI</td>
              <td style={{ background: '#F1F5F9', fontWeight: 700, border: '1px solid #CBD5E1' }}>Marco de Referencia</td>
              <td style={{ border: '1px solid #CBD5E1' }}>ISO 27001:2022 · NIST CSF 2.0 · OSINT</td>
            </tr>
          </tbody>
        </table>

        <div
          style={{
            marginTop: 14,
            paddingTop: 10,
            borderTop: '2px solid #031029',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 9,
            color: '#64748B',
          }}
        >
          <span><strong>RAY: Cyber-Madurez Core</strong> — Todos los derechos reservados</span>
          <span>Documento generado por plataforma oficial de diagnóstico SGSI</span>
        </div>
      </div>
    </section>
  );
};

// ── Marco de Páginas Interiores con Encabezado y Pie Repetitivo RAY ──────────

const RayDocumentShell: React.FC<{
  orgName: string;
  documentCode: string;
  children: React.ReactNode;
}> = ({ orgName, documentCode, children }) => {
  const issuedShort = new Date().toLocaleDateString('es-CO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  return (
    <div className="ray-doc-interior-wrap">
      <table className="ray-doc-shell">
        <thead>
          <tr>
            <td className="ray-doc-running-header">
              <div className="ray-doc-running-header-inner">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <img src={rayLogo} alt="RAY" style={{ width: 20, height: 20, objectFit: 'contain' }} />
                  <span style={{ fontSize: 10.5, fontWeight: 800, color: '#031029', letterSpacing: 0.4 }}>
                    RAY: CYBER-MADUREZ CORE
                  </span>
                  <span style={{ fontSize: 9.5, color: '#64748B' }}>
                    | Informe Oficial de Madurez en Ciberseguridad
                  </span>
                </div>
                <div style={{ fontSize: 9.5, fontWeight: 700, color: '#0B3D91', textAlign: 'right' }}>
                  {orgName} · Ref. {documentCode}
                </div>
              </div>
            </td>
          </tr>
        </thead>

        <tbody>
          <tr>
            <td className="ray-doc-body-cell">{children}</td>
          </tr>
        </tbody>

        <tfoot>
          <tr>
            <td className="ray-doc-running-footer">
              <div className="ray-doc-running-footer-inner">
                <span>CONFIDENCIAL — Uso exclusivo para la Dirección de {orgName} y el Auditor SGSI</span>
                <span>RAY: Cyber-Madurez Core · ISO/IEC 27001:2022 · {issuedShort}</span>
              </div>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
};

// ── Sección Común: Marco Metodológico y Glosario con Hipervínculos Oficiales ──

const MethodologySection: React.FC<{ num: string }> = ({ num }) => (
  <div className="ray-doc-section">
    <ChapterHeading
      num={num}
      title="Marco Metodológico, Normativo y Glosario de Referencias"
      subtitle="Estándares internacionales aplicados y definiciones claras con enlaces clicables a sus fuentes oficiales (activos tanto en pantalla como en el PDF)."
    />
    <table className="ray-doc-table print-avoid-break" style={{ marginBottom: 14 }}>
      <thead>
        <tr>
          <th style={{ width: '24%' }}>Estándar / Marco</th>
          <th style={{ width: '34%' }}>Aplicación en el Diagnóstico</th>
          <th>Criterio de Evaluación y Enlace Oficial</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <DocRefLink href={DOC_REFS.iso27001}>ISO/IEC 27001:2022</DocRefLink>
          </td>
          <td>Estructura de controles del Anexo A (A.5 Organizacionales, A.6 Personas, A.7 Físicos, A.8 Tecnológicos) y Cláusulas 7.5 y 9.3.</td>
          <td>
            Umbral objetivo de madurez establecido en <strong>80%</strong> para demostrar eficacia operativa del{' '}
            <DocRefLink href={DOC_REFS.infoSec}>SGSI</DocRefLink>.
          </td>
        </tr>
        <tr>
          <td>
            <DocRefLink href={DOC_REFS.iso27002}>ISO/IEC 27002:2022</DocRefLink> &amp;{' '}
            <DocRefLink href={DOC_REFS.nistCsf}>NIST CSF 2.0</DocRefLink>
          </td>
          <td>
            Clasificación multidimensional por Tipo de Control (Preventivo, Detectivo, Correctivo),{' '}
            <DocRefLink href={DOC_REFS.ciaTriad}>Tríada CIA</DocRefLink> y 5 Funciones NIST (Identificar, Proteger, Detectar, Responder, Recuperar).
          </td>
          <td>Identificación de desequilibrios entre prevención, detección temprana y capacidad de recuperación.</td>
        </tr>
        <tr>
          <td>
            <DocRefLink href={DOC_REFS.iso27004}>ISO/IEC 27004:2016</DocRefLink>
          </td>
          <td>Medición cuantitativa mediante escala Likert normalizada (1 a 5), ponderada por criticidad del control (peso 1.0, 0.7 y 0.4) e inversión psicométrica en ítems negativos.</td>
          <td>Conversión a índice porcentual de madurez (0%–100%) mapeado en 5 niveles progresivos.</td>
        </tr>
        <tr>
          <td>
            <DocRefLink href={DOC_REFS.osint}>Inteligencia OSINT</DocRefLink>
          </td>
          <td>Evaluación de controles expuestos a reconocimiento pasivo, fuga documental, credenciales comprometidas e ingeniería social.</td>
          <td>Índice de Exposición = 100% menos Nivel de Protección en controles catalogados como vectores OSINT.</td>
        </tr>
      </tbody>
    </table>

    {/* Glosario ejecutivo para lectores no técnicos */}
    <div className="print-avoid-break">
      <div style={{ fontSize: 10.5, fontWeight: 800, color: '#031029', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.4 }}>
        Glosario Ejecutivo para Lectores No Técnicos (Referencias Clicables)
      </div>
      <table className="ray-doc-table" style={{ fontSize: 9.8 }}>
        <thead>
          <tr>
            <th style={{ width: '24%' }}>Término / Sigla</th>
            <th>Explicación en lenguaje claro</th>
            <th style={{ width: '22%' }}>Fuente Oficial</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>SGSI</strong></td>
            <td>Sistema de Gestión de Seguridad de la Información: conjunto de políticas, procesos y controles para proteger la información de la empresa.</td>
            <td><DocRefLink href={DOC_REFS.infoSec}>Glosario NIST CSRC</DocRefLink></td>
          </tr>
          <tr>
            <td><strong>Tríada CIA (C·I·D)</strong></td>
            <td>Los tres pilares de la seguridad: <strong>Confidencialidad</strong> (que solo accedan autorizados), <strong>Integridad</strong> (que los datos no se alteren indebidamente) y <strong>Disponibilidad</strong> (que funcionen cuando se necesiten).</td>
            <td><DocRefLink href={DOC_REFS.ciaTriad}>Definición CIA (NIST)</DocRefLink></td>
          </tr>
          <tr>
            <td><strong>Anexo A (A.5 – A.8)</strong></td>
            <td>Catálogo oficial de controles de ISO/IEC 27001:2022 agrupados en 4 frentes: Organizacionales (A.5), Personas (A.6), Físicos (A.7) y Tecnológicos (A.8).</td>
            <td><DocRefLink href={DOC_REFS.iso27001}>ISO/IEC 27001:2022</DocRefLink></td>
          </tr>
          <tr>
            <td><strong>NIST CSF 2.0</strong></td>
            <td>Marco del Instituto Nacional de Estándares de EE. UU. que organiza la defensa cibernética en 5 funciones: Identificar, Proteger, Detectar, Responder y Recuperar.</td>
            <td><DocRefLink href={DOC_REFS.nistCsf}>NIST Cyberframework</DocRefLink></td>
          </tr>
          <tr>
            <td><strong>OSINT</strong></td>
            <td>Inteligencia de Fuentes Abiertas: información pública (redes sociales, metadatos, correos filtrados, servicios expuestos) que un atacante puede usar antes de atacar.</td>
            <td><DocRefLink href={DOC_REFS.osint}>OSINT Framework</DocRefLink></td>
          </tr>
          <tr>
            <td><strong>Brecha de Control (A.8.8) vs. CVE</strong></td>
            <td>Este informe evalúa <strong>brechas en controles organizacionales y técnicos</strong> (ej. falta de MFA, parches o políticas). No lista códigos <strong>CVE</strong> puntuales de software, ya que estos requieren un escaneo técnico de infraestructura; para consultar catálogos CVE oficiales visite MITRE/NVD.</td>
            <td>
              <DocRefLink href={DOC_REFS.cve}>CVE.org</DocRefLink> ·{' '}
              <DocRefLink href={DOC_REFS.nvd}>NVD NIST</DocRefLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
);

// ── Sección Común: Validación, Confidencialidad y Firmas ──────────────────────

const SignOffSection: React.FC<{
  num: string;
  orgName: string;
  evaluatorName: string;
  documentCode: string;
}> = ({ num, orgName, evaluatorName, documentCode }) => {
  const timestamp = new Date().toLocaleString('es-CO');
  return (
    <div className="ray-doc-section print-avoid-break" style={{ marginTop: 18 }}>
      <ChapterHeading
        num={num}
        title="Formalización, Confidencialidad y Firmas de Entrega"
      />
      <div
        style={{
          background: '#F8FAFC',
          border: '1px solid #CBD5E1',
          borderLeft: '4px solid #031029',
          padding: '10px 14px',
          fontSize: 10,
          color: '#334155',
          marginBottom: 18,
          lineHeight: 1.5,
        }}
      >
        <strong>Declaración de Confidencialidad y Alcance:</strong> El presente documento (Ref. <strong>{documentCode}</strong>)
        contiene información sensible sobre la postura de seguridad y brechas detectadas en <strong>{orgName}</strong>. Su
        distribución queda restringida exclusivamente a la Alta Dirección, Responsables de Seguridad de la Información y
        Equipo Auditor designado (ISO/IEC 27001 Cláusula 9.3). Los resultados representan una fotografía técnica basada en las
        evidencias y declaraciones registradas durante la evaluación y no sustituyen una auditoría de certificación acreditada.
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 36, marginTop: 26, marginBottom: 18 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ height: 42 }} />
          <div style={{ borderTop: '1px solid #475569', width: '84%', margin: '0 auto 6px' }} />
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#031029' }}>{evaluatorName}</div>
          <div style={{ fontSize: 9.5, color: '#64748B' }}>Evaluador / Auditor Responsable · RAY: Cyber-Madurez Core</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ height: 42 }} />
          <div style={{ borderTop: '1px solid #475569', width: '84%', margin: '0 auto 6px' }} />
          <div style={{ fontSize: 11.5, fontWeight: 800, color: '#031029' }}>Representante de {orgName}</div>
          <div style={{ fontSize: 9.5, color: '#64748B' }}>Recibido y Revisión por la Dirección (ISO/IEC 27001 Cl. 9.3)</div>
        </div>
      </div>

      <div
        style={{
          borderTop: '1px solid #E2E8F0',
          paddingTop: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 9,
          color: '#64748B',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <img src={rayLogo} alt="RAY" style={{ width: 22, height: 22, objectFit: 'contain' }} />
          <span>Emitido oficialmente por <strong>RAY: Cyber-Madurez Core</strong></span>
        </div>
        <span>Registro de emisión: {timestamp}</span>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// A. DOCUMENTO EDITORIAL PARA EVALUACIÓN INDIVIDUAL (ReportViewPage)
// ═══════════════════════════════════════════════════════════════════════════════

export type IndividualReportQuestion = {
  id: string;
  text: string;
  valor?: number;
  comentario?: string;
};

export const RayIndividualReportDocument: React.FC<{
  report: ReportDetail;
  formTitle: string;
  questions: IndividualReportQuestion[];
  preview?: boolean;
}> = ({ report, formTitle, questions, preview = true }) => {
  const documentCode = `RAY-SGSI-EV-${String(report.id).padStart(4, '0')}`;
  const scoreCol = semanticColor(report.score);
  const gapToTarget = Math.max(0, 80 - report.score);
  const highRecs = report.recommendations.filter((r) => r.priority === 'alta').length;

  return (
    <div className={`ray-doc-root ${preview ? 'ray-doc-preview' : ''}`}>
      {/* PÁGINA 1 — PORTADA CORPORATIVA RAY */}
      <RayCoverPage
        reportTitle="Informe de Diagnóstico de Madurez en Ciberseguridad"
        reportTypeLabel="Auditoría Individual de Controles SGSI"
        orgName={report.orgName}
        scopeLabel={`${formTitle} (${report.answeredQuestions} de ${report.totalQuestions} controles respondidos)`}
        evaluatorName={report.evaluator}
        evaluationDate={report.date}
        documentCode={documentCode}
        kpis={[
          { label: 'Madurez Global', value: `${report.score}%`, accent: scoreCol },
          { label: 'Nivel Alcanzado', value: report.level, accent: '#0B3D91' },
          { label: 'Cobertura', value: `${report.answeredQuestions}/${report.totalQuestions}` },
          { label: 'Acciones Prioritarias', value: `${highRecs} críticas`, accent: highRecs > 0 ? '#B91C1C' : '#15803D' },
        ]}
      />

      {/* PÁGINAS 2..N — CONTENIDO EDITORIAL CON ENCABEZADO Y PIE RAY */}
      <RayDocumentShell orgName={report.orgName} documentCode={documentCode}>
        {/* 01 — Resumen Ejecutivo */}
        <div className="ray-doc-section print-avoid-break">
          <ChapterHeading
            num="01"
            title="Resumen Ejecutivo y Diagnóstico de Madurez"
            subtitle="Consolidación del nivel de cumplimiento ponderado y posición frente a la escala normativa ISO/IEC 27004."
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 16, alignItems: 'start' }}>
            {/* Columna izquierda: indicador y dictamen */}
            <div style={{ border: '1px solid #CBD5E1', padding: '14px 16px', background: '#F8FAFC' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
                <MaturityDonutSvg score={report.score} color={scoreCol} />
                <div>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                    Clasificación Actual
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 900, color: scoreCol, marginTop: 2 }}>
                    {report.level}
                  </div>
                  <div style={{ fontSize: 10.5, color: '#334155', marginTop: 6 }}>
                    <strong>Brecha vs. Meta ISO (80%):</strong>{' '}
                    <span style={{ color: gapToTarget > 0 ? '#B45309' : '#15803D', fontWeight: 700 }}>
                      {gapToTarget > 0 ? `-${gapToTarget} pts porcentuales` : 'Meta superada'}
                    </span>
                  </div>
                  <div style={{ fontSize: 10.5, color: '#334155', marginTop: 3 }}>
                    <strong>Estado de Evaluación:</strong> {report.estado}
                  </div>
                </div>
              </div>

              <div
                style={{
                  borderTop: '1px solid #CBD5E1',
                  paddingTop: 10,
                  fontSize: 10.5,
                  color: '#1E293B',
                  lineHeight: 1.55,
                  textAlign: 'justify',
                }}
              >
                {executiveNarrative(report.orgName, report.score, report.answeredQuestions, report.totalQuestions)}
              </div>
            </div>

            {/* Columna derecha: Escala oficial de 5 niveles */}
            <div>
              <table className="ray-doc-table" style={{ fontSize: 9.5 }}>
                <thead>
                  <tr>
                    <th style={{ width: '36%' }}>Escala de Madurez</th>
                    <th style={{ width: '20%', textAlign: 'center' }}>Rango</th>
                    <th>Descripción Operativa</th>
                  </tr>
                </thead>
                <tbody>
                  {MATURITY_SCALE.map((row) => {
                    const isCurrent = report.score >= row.min && report.score <= row.max;
                    return (
                      <tr
                        key={row.level}
                        style={{
                          background: isCurrent ? '#DBEAFE' : undefined,
                          fontWeight: isCurrent ? 700 : 400,
                        }}
                      >
                        <td style={{ color: isCurrent ? '#0B3D91' : '#0F172A' }}>
                          {row.level}
                          {isCurrent ? ' (Actual)' : ''}
                        </td>
                        <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>{row.range}</td>
                        <td>{row.desc}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* 02 — Marco Metodológico */}
        <MethodologySection num="02" />

        {/* 03 — Desempeño por Dominio ISO 27001 */}
        <div className="ray-doc-section">
          <ChapterHeading
            num="03"
            title="Desempeño por Dominios Temáticos (ISO/IEC 27001:2022)"
            subtitle="Evaluación comparativa de madurez por dominio frente a la meta objetivo del 80% y cobertura sobre la Tríada CIA."
          />

          <div className="print-avoid-break" style={{ border: '1px solid #CBD5E1', padding: '12px 14px', marginBottom: 14, background: '#FFFFFF' }}>
            <HorizontalBarChartSvg
              items={report.categories.map((c) => ({ label: c.name, value: c.value }))}
            />
          </div>

          <table className="ray-doc-table">
            <thead>
              <tr>
                <th>Dominio Temático ISO 27001</th>
                <th style={{ width: '11%', textAlign: 'center' }}>Madurez</th>
                <th style={{ width: '12%', textAlign: 'center' }}>Brecha (80%)</th>
                <th style={{ width: '11%', textAlign: 'center' }}>Controles</th>
                <th style={{ width: '15%', textAlign: 'center' }}>Tríada CIA</th>
                <th style={{ width: '13%', textAlign: 'center' }}>Dictamen</th>
              </tr>
            </thead>
            <tbody>
              {report.categories.map((cat) => {
                const col = semanticColor(cat.value);
                const bg = semanticBg(cat.value);
                const gap = Math.max(0, 80 - cat.value);
                const ciaFlags = [
                  cat.dimensions.confidencialidad ? 'C' : null,
                  cat.dimensions.integridad ? 'I' : null,
                  cat.dimensions.disponibilidad ? 'D' : null,
                ]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <tr key={cat.id}>
                    <td style={{ fontWeight: 700, color: '#031029' }}>{cat.name}</td>
                    <td style={{ textAlign: 'center', fontWeight: 800, color: col }}>{cat.value}%</td>
                    <td style={{ textAlign: 'center', color: gap > 0 ? '#B45309' : '#15803D', fontWeight: 700 }}>
                      {gap > 0 ? `-${gap}%` : 'Cumple'}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {cat.answered}/{cat.total}
                    </td>
                    <td style={{ textAlign: 'center', fontWeight: 700, color: '#0B3D91' }}>
                      {ciaFlags || '—'}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '2px 7px',
                          background: bg,
                          color: col,
                          fontWeight: 800,
                          fontSize: 9.5,
                        }}
                      >
                        {statusVerdict(cat.value)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 04 — Plan de Remediación Priorizado */}
        <div className="ray-doc-section">
          <ChapterHeading
            num="04"
            title="Plan de Remediación Priorizado (Hoja de Ruta SGSI)"
            subtitle="Acciones correctivas y de mejora ordenadas por severidad del riesgo y horizonte de implementación recomendado."
          />

          {report.recommendations.length === 0 ? (
            <div style={{ border: '1px solid #CBD5E1', padding: 12, fontSize: 10.5, color: '#15803D', background: '#F0FDF4' }}>
              Todos los dominios evaluados superan satisfactoriamente los umbrales de cumplimiento esperados.
            </div>
          ) : (
            <table className="ray-doc-table">
              <thead>
                <tr>
                  <th style={{ width: '13%', textAlign: 'center' }}>Prioridad</th>
                  <th style={{ width: '25%' }}>Dominio / Control</th>
                  <th>Acción Correctiva Recomendada</th>
                  <th style={{ width: '14%', textAlign: 'center' }}>Horizonte</th>
                </tr>
              </thead>
              <tbody>
                {report.recommendations.map((rec, i) => {
                  const isHigh = rec.priority === 'alta';
                  const isMed = rec.priority === 'media';
                  const badgeBg = isHigh ? '#FEE2E2' : isMed ? '#FEF3C7' : '#DBEAFE';
                  const badgeCol = isHigh ? '#B91C1C' : isMed ? '#B45309' : '#1D4ED8';
                  const label = isHigh ? 'CRÍTICA / ALTA' : isMed ? 'MEDIA' : 'MEJORA';
                  const horizon = isHigh ? '0 – 30 días' : isMed ? '30 – 90 días' : '90 – 180 días';
                  return (
                    <tr key={`${rec.control}-${i}`}>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 6px',
                            background: badgeBg,
                            color: badgeCol,
                            fontWeight: 800,
                            fontSize: 9,
                          }}
                        >
                          {label}
                        </span>
                      </td>
                      <td style={{ fontWeight: 700, color: '#031029' }}>{rec.control}</td>
                      <td>{rec.text}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700, whiteSpace: 'nowrap' }}>{horizon}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* 05 — Anexo Técnico: Detalle de Respuestas y Evidencias */}
        {questions.length > 0 && (
          <div className="ray-doc-section ray-doc-break-before">
            <ChapterHeading
              num="05"
              title="Anexo Técnico: Matriz de Controles Evaluados y Evidencias"
              subtitle={`Registro completo del cuestionario "${formTitle}" con calificaciones en escala Likert (1–5) y observaciones de auditoría.`}
            />

            <table className="ray-doc-table">
              <thead>
                <tr>
                  <th style={{ width: '6%', textAlign: 'center' }}>#</th>
                  <th style={{ width: '54%' }}>Pregunta / Control Evaluado</th>
                  <th style={{ width: '12%', textAlign: 'center' }}>Puntaje</th>
                  <th style={{ width: '28%' }}>Evidencia / Comentario</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((q, idx) => {
                  const pct = q.valor !== undefined ? Math.round(q.valor * 20) : null;
                  const col = pct !== null ? semanticColor(pct) : '#64748B';
                  const bg = pct !== null ? semanticBg(pct) : '#F1F5F9';
                  return (
                    <tr key={q.id}>
                      <td style={{ textAlign: 'center', color: '#64748B', fontWeight: 700 }}>{idx + 1}</td>
                      <td>{q.text}</td>
                      <td style={{ textAlign: 'center' }}>
                        {q.valor !== undefined ? (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '2px 7px',
                              background: bg,
                              color: col,
                              fontWeight: 800,
                              fontSize: 9.5,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {q.valor}/5 ({pct}%)
                          </span>
                        ) : (
                          <span style={{ color: '#94A3B8' }}>Sin resp.</span>
                        )}
                      </td>
                      <td style={{ color: '#475569' }}>{q.comentario || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 06 — Formalización y Firmas */}
        <SignOffSection
          num="06"
          orgName={report.orgName}
          evaluatorName={report.evaluator}
          documentCode={documentCode}
        />
      </RayDocumentShell>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// B. DOCUMENTO EDITORIAL CONSOLIDADO 360° (ResultsDashboardPage / Power BI)
// ═══════════════════════════════════════════════════════════════════════════════

export type PowerBiReportMetrics = {
  totalRecords: number;
  answeredCount: number;
  globalScore: number;
  maturity: { label: string; color: string; cmmi: number };
  docScore: number;
  genScore: number;
  docCount: number;
  genCount: number;
  osintProtectionScore: number;
  osintExposureRisk: number;
  osintCount: number;
  criticalGaps: EnrichedQuestionAnswer[];
  byNist: { func: NistFunction; score: number; count: number }[];
  byAnnex: { cat: IsoAnnexCategory; score: number; count: number }[];
  ciaScores: { Confidencialidad: number; Integridad: number; Disponibilidad: number };
  byTier: { tier: OrgLevelTier; score: number; count: number }[];
  perceptionGaps: {
    text: string;
    domain: string;
    isoRef: string;
    tiAvg: number | null;
    dirAvg: number | null;
    delta: number;
  }[];
  byDomain: {
    domain: string;
    isoRef: string;
    annex: IsoAnnexCategory;
    nist: NistFunction;
    score: number;
    answeredCount: number;
    totalCount: number;
    criticalCount: number;
    recommendation: string;
  }[];
  osintBreakdown: { category: string; protection: number; exposure: number; count: number }[];
};

export const RayPowerBiReportDocument: React.FC<{
  orgName: string;
  scopeLabel: string;
  evaluatorName: string;
  documentCode: string;
  metrics: PowerBiReportMetrics;
  records: EnrichedQuestionAnswer[];
}> = ({ orgName, scopeLabel, evaluatorName, documentCode, metrics, records }) => {
  const scoreCol = semanticColor(metrics.globalScore);
  const gapToTarget = Math.max(0, 80 - metrics.globalScore);
  const todayIso = new Date().toISOString().slice(0, 10);

  // Hoja de ruta priorizada: dominios bajo 80% ordenados de menor a mayor madurez
  const remediationDomains = metrics.byDomain.filter((d) => d.score < 80);

  const ciaRows = [
    {
      key: 'c',
      label: 'Confidencialidad',
      score: metrics.ciaScores?.Confidencialidad ?? 0,
      count: records.filter((r) => r.cia?.c && r.score !== null).length,
    },
    {
      key: 'i',
      label: 'Integridad',
      score: metrics.ciaScores?.Integridad ?? 0,
      count: records.filter((r) => r.cia?.i && r.score !== null).length,
    },
    {
      key: 'a',
      label: 'Disponibilidad',
      score: metrics.ciaScores?.Disponibilidad ?? 0,
      count: records.filter((r) => r.cia?.a && r.score !== null).length,
    },
  ];

  const maturityLabel = metrics.maturity?.label || `Nivel ${metrics.maturity?.cmmi ?? 1}`;
  const maturityShort = maturityLabel.split(' · ')[0] || maturityLabel;

  return (
    <div className="ray-doc-root print-only">
      {/* PÁGINA 1 — PORTADA CORPORATIVA RAY 360° */}
      <RayCoverPage
        reportTitle="Informe Ejecutivo Consolidado de Postura en Ciberseguridad"
        reportTypeLabel="Analítica Multidimensional SGSI · Vista 360°"
        orgName={orgName}
        scopeLabel={scopeLabel}
        evaluatorName={evaluatorName}
        evaluationDate={todayIso}
        documentCode={documentCode}
        kpis={[
          { label: 'Madurez Global', value: `${metrics.globalScore}%`, accent: scoreCol },
          { label: 'Nivel SGSI', value: maturityShort, accent: '#0B3D91' },
          { label: 'Brechas Críticas', value: `${metrics.criticalGaps.length}`, accent: metrics.criticalGaps.length > 0 ? '#B91C1C' : '#15803D' },
          { label: 'Riesgo OSINT', value: `${metrics.osintExposureRisk}%`, accent: metrics.osintExposureRisk > 35 ? '#B45309' : '#15803D' },
        ]}
      />

      {/* PÁGINAS 2..N — CONTENIDO EDITORIAL CONSOLIDADO */}
      <RayDocumentShell orgName={orgName} documentCode={documentCode}>
        {/* 01 — Resumen Ejecutivo 360° */}
        <div className="ray-doc-section print-avoid-break">
          <ChapterHeading
            num="01"
            title="Resumen Ejecutivo Consolidado 360°"
            subtitle="Síntesis gerencial del índice de madurez, coherencia documental-operativa y desempeño por estamento organizacional."
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 16, alignItems: 'start', marginBottom: 14 }}>
            <div style={{ border: '1px solid #CBD5E1', padding: '14px 16px', background: '#F8FAFC' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 10 }}>
                <MaturityDonutSvg score={metrics.globalScore} color={scoreCol} />
                <div>
                  <div style={{ fontSize: 9.5, fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                    Nivel de Madurez SGSI
                  </div>
                  <div style={{ fontSize: 16, fontWeight: 900, color: scoreCol, marginTop: 2 }}>
                    {maturityLabel}
                  </div>
                  <div style={{ fontSize: 10.5, color: '#334155', marginTop: 5 }}>
                    <strong>Controles Evaluados:</strong> {metrics.answeredCount} / {metrics.totalRecords}
                  </div>
                  <div style={{ fontSize: 10.5, color: '#334155', marginTop: 2 }}>
                    <strong>Brecha vs. Meta ISO (80%):</strong>{' '}
                    <span style={{ color: gapToTarget > 0 ? '#B45309' : '#15803D', fontWeight: 700 }}>
                      {gapToTarget > 0 ? `-${gapToTarget} pts` : 'Meta cumplida'}
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ borderTop: '1px solid #CBD5E1', paddingTop: 9, fontSize: 10.2, color: '#1E293B', lineHeight: 1.5, textAlign: 'justify' }}>
                {executiveNarrative(orgName, metrics.globalScore, metrics.answeredCount, metrics.totalRecords)}
              </div>
            </div>

            {/* Indicadores clave de gobierno vs operación y niveles */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <table className="ray-doc-table" style={{ fontSize: 9.8 }}>
                <thead>
                  <tr>
                    <th>Dimensión Ejecutiva</th>
                    <th style={{ width: '24%', textAlign: 'center' }}>Resultado</th>
                    <th style={{ width: '24%', textAlign: 'center' }}>Controles</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Gobierno Documental (Cl. 7.5)</strong></td>
                    <td style={{ textAlign: 'center', fontWeight: 800, color: semanticColor(metrics.docScore) }}>{metrics.docScore}%</td>
                    <td style={{ textAlign: 'center' }}>{metrics.docCount}</td>
                  </tr>
                  <tr>
                    <td><strong>Ejecución Operativa Real</strong></td>
                    <td style={{ textAlign: 'center', fontWeight: 800, color: semanticColor(metrics.genScore) }}>{metrics.genScore}%</td>
                    <td style={{ textAlign: 'center' }}>{metrics.genCount}</td>
                  </tr>
                  <tr>
                    <td><strong>Protección frente a OSINT</strong></td>
                    <td style={{ textAlign: 'center', fontWeight: 800, color: semanticColor(metrics.osintProtectionScore) }}>{metrics.osintProtectionScore}%</td>
                    <td style={{ textAlign: 'center' }}>{metrics.osintCount}</td>
                  </tr>
                  {metrics.byTier.map((t) => (
                    <tr key={t.tier}>
                      <td>{t.tier}</td>
                      <td style={{ textAlign: 'center', fontWeight: 800, color: semanticColor(t.score) }}>{t.score}%</td>
                      <td style={{ textAlign: 'center' }}>{t.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* 02 — Cobertura Normativa: NIST Radar + Anexo A + Tríada CIA */}
        <div className="ray-doc-section print-avoid-break">
          <ChapterHeading
            num="02"
            title="Cobertura Normativa: NIST CSF 2.0, Anexo A ISO 27001 y Tríada CIA"
            subtitle="Balance entre las cinco funciones del ciclo de ciberseguridad, los cuatro grupos temáticos del Anexo A y las propiedades de seguridad."
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 18, alignItems: 'center' }}>
            <div style={{ border: '1px solid #CBD5E1', padding: '10px 12px', textAlign: 'center', background: '#FFFFFF' }}>
              <div style={{ fontSize: 10, fontWeight: 800, color: '#031029', marginBottom: 6, textTransform: 'uppercase' }}>
                Radar de Capacidades NIST CSF (Meta 80%)
              </div>
              <NistRadarDocSvg data={metrics.byNist} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <table className="ray-doc-table">
                <thead>
                  <tr>
                    <th>Categoría Anexo A (ISO 27001:2022)</th>
                    <th style={{ width: '20%', textAlign: 'center' }}>Madurez</th>
                    <th style={{ width: '18%', textAlign: 'center' }}>Ítems</th>
                    <th style={{ width: '20%', textAlign: 'center' }}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.byAnnex.map((a) => (
                    <tr key={a.cat}>
                      <td style={{ fontWeight: 700 }}>{a.cat}</td>
                      <td style={{ textAlign: 'center', fontWeight: 800, color: semanticColor(a.score) }}>{a.score}%</td>
                      <td style={{ textAlign: 'center' }}>{a.count}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ padding: '1px 6px', background: semanticBg(a.score), color: semanticColor(a.score), fontWeight: 800, fontSize: 9 }}>
                          {statusVerdict(a.score)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <table className="ray-doc-table">
                <thead>
                  <tr>
                    <th>Propiedad de Seguridad (Tríada CIA)</th>
                    <th style={{ width: '20%', textAlign: 'center' }}>Protección</th>
                    <th style={{ width: '18%', textAlign: 'center' }}>Controles</th>
                    <th style={{ width: '20%', textAlign: 'center' }}>Dictamen</th>
                  </tr>
                </thead>
                <tbody>
                  {ciaRows.map((c) => (
                    <tr key={c.key}>
                      <td style={{ fontWeight: 700 }}>{c.label}</td>
                      <td style={{ textAlign: 'center', fontWeight: 800, color: semanticColor(c.score) }}>{c.score}%</td>
                      <td style={{ textAlign: 'center' }}>{c.count}</td>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ padding: '1px 6px', background: semanticBg(c.score), color: semanticColor(c.score), fontWeight: 800, fontSize: 9 }}>
                          {statusVerdict(c.score)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* 03 — Ranking Total de los 18 Dominios Temáticos */}
        <div className="ray-doc-section">
          <ChapterHeading
            num="03"
            title="Ranking Integral de Dominios Temáticos (Anexo A ISO/IEC 27001:2022)"
            subtitle="Ordenados desde el dominio con mayor brecha de riesgo (#1) hasta el de mayor madurez organizacional."
          />

          <table className="ray-doc-table">
            <thead>
              <tr>
                <th style={{ width: '6%', textAlign: 'center' }}>#</th>
                <th style={{ width: '32%' }}>Dominio Temático</th>
                <th style={{ width: '18%' }}>Referencia ISO</th>
                <th style={{ width: '13%' }}>NIST</th>
                <th style={{ width: '11%', textAlign: 'center' }}>Madurez</th>
                <th style={{ width: '10%', textAlign: 'center' }}>Brechas Crít.</th>
                <th style={{ width: '10%', textAlign: 'center' }}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {metrics.byDomain.map((d, idx) => (
                <tr key={d.domain}>
                  <td style={{ textAlign: 'center', fontWeight: 800, color: '#64748B' }}>{idx + 1}</td>
                  <td style={{ fontWeight: 700, color: '#031029' }}>{d.domain}</td>
                  <td style={{ color: '#0B3D91', fontWeight: 600 }}>{d.isoRef}</td>
                  <td>{d.nist}</td>
                  <td style={{ textAlign: 'center', fontWeight: 800, color: semanticColor(d.score) }}>{d.score}%</td>
                  <td style={{ textAlign: 'center', fontWeight: 700, color: d.criticalCount > 0 ? '#B91C1C' : '#15803D' }}>
                    {d.criticalCount}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span style={{ padding: '1px 5px', background: semanticBg(d.score), color: semanticColor(d.score), fontWeight: 800, fontSize: 9 }}>
                      {statusVerdict(d.score)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 04 — Espejo de Percepción (Dirección vs TI) & Vectores OSINT */}
        {(metrics.perceptionGaps.length > 0 || metrics.osintBreakdown.length > 0) && (
          <div className="ray-doc-section">
            <ChapterHeading
              num="04"
              title="Espejo de Percepción (Dirección vs. TI) y Exposición OSINT"
              subtitle="Cruce de controles compartidos entre Alta Dirección y Área Técnica, junto con la superficie de exposición abierta."
            />

            {metrics.perceptionGaps.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 11, fontWeight: 800, color: '#031029', marginBottom: 6 }}>
                  4.1 Controles Cruzados Alta Dirección vs. Operación TI (Controles tec_est)
                </div>
                <table className="ray-doc-table">
                  <thead>
                    <tr>
                      <th style={{ width: '20%' }}>Dominio / ISO</th>
                      <th>Control Evaluado en Ambos Niveles</th>
                      <th style={{ width: '11%', textAlign: 'center' }}>Dirección</th>
                      <th style={{ width: '11%', textAlign: 'center' }}>Realidad TI</th>
                      <th style={{ width: '12%', textAlign: 'center' }}>Desfase</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.perceptionGaps.map((g, idx) => {
                      const isOverconfident = g.delta >= 15;
                      const gapCol = isOverconfident ? '#B91C1C' : g.delta <= -15 ? '#B45309' : '#15803D';
                      return (
                        <tr key={idx}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{g.domain}</div>
                            <div style={{ fontSize: 9, color: '#0B3D91' }}>{g.isoRef}</div>
                          </td>
                          <td>{g.text}</td>
                          <td style={{ textAlign: 'center', fontWeight: 700 }}>
                            {g.dirAvg !== null ? `${g.dirAvg}%` : '—'}
                          </td>
                          <td style={{ textAlign: 'center', fontWeight: 700 }}>
                            {g.tiAvg !== null ? `${g.tiAvg}%` : '—'}
                          </td>
                          <td style={{ textAlign: 'center', fontWeight: 800, color: gapCol }}>
                            {g.dirAvg !== null && g.tiAvg !== null
                              ? g.delta > 0
                                ? `+${g.delta}%`
                                : `${g.delta}%`
                              : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {metrics.osintBreakdown.length > 0 && (
              <div className="print-avoid-break">
                <div style={{ fontSize: 11, fontWeight: 800, color: '#031029', marginBottom: 6 }}>
                  4.2 Vectores de Exposición OSINT e Ingeniería Social
                </div>
                <table className="ray-doc-table">
                  <thead>
                    <tr>
                      <th>Vector de Exposición OSINT</th>
                      <th style={{ width: '15%', textAlign: 'center' }}>Controles</th>
                      <th style={{ width: '18%', textAlign: 'center' }}>Protección</th>
                      <th style={{ width: '18%', textAlign: 'center' }}>Riesgo Expuesto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.osintBreakdown.map((o) => (
                      <tr key={o.category}>
                        <td style={{ fontWeight: 700 }}>{o.category}</td>
                        <td style={{ textAlign: 'center' }}>{o.count}</td>
                        <td style={{ textAlign: 'center', fontWeight: 800, color: semanticColor(o.protection) }}>{o.protection}%</td>
                        <td style={{ textAlign: 'center', fontWeight: 800, color: o.exposure >= 40 ? '#B91C1C' : o.exposure >= 25 ? '#B45309' : '#15803D' }}>
                          {o.exposure}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 05 — Plan de Remediación Priorizado */}
        <div className="ray-doc-section">
          <ChapterHeading
            num="05"
            title="Hoja de Ruta de Remediación Priorizada"
            subtitle="Recomendaciones tácticas y estratégicas para los dominios que se encuentran por debajo de la meta ISO 27001 (80%)."
          />

          {remediationDomains.length === 0 ? (
            <div style={{ border: '1px solid #CBD5E1', padding: 12, fontSize: 10.5, color: '#15803D', background: '#F0FDF4' }}>
              Todos los dominios evaluados en el alcance actual cumplen o superan el umbral óptimo del 80%.
            </div>
          ) : (
            <table className="ray-doc-table">
              <thead>
                <tr>
                  <th style={{ width: '12%', textAlign: 'center' }}>Prioridad</th>
                  <th style={{ width: '24%' }}>Dominio / Control ISO</th>
                  <th style={{ width: '10%', textAlign: 'center' }}>Actual</th>
                  <th>Acción Recomendada de Remediación</th>
                  <th style={{ width: '13%', textAlign: 'center' }}>Horizonte</th>
                </tr>
              </thead>
              <tbody>
                {remediationDomains.map((d) => {
                  const isCrit = d.score < 50 || d.criticalCount > 0;
                  const isMed = !isCrit && d.score < 70;
                  const badgeBg = isCrit ? '#FEE2E2' : isMed ? '#FEF3C7' : '#DBEAFE';
                  const badgeCol = isCrit ? '#B91C1C' : isMed ? '#B45309' : '#1D4ED8';
                  const label = isCrit ? 'CRÍTICA' : isMed ? 'ALTA' : 'MEDIA';
                  const horizon = isCrit ? '0 – 30 días' : isMed ? '30 – 90 días' : '90 – 180 días';
                  return (
                    <tr key={d.domain}>
                      <td style={{ textAlign: 'center' }}>
                        <span style={{ padding: '2px 6px', background: badgeBg, color: badgeCol, fontWeight: 800, fontSize: 9 }}>
                          {label}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#031029' }}>{d.domain}</div>
                        <div style={{ fontSize: 9, color: '#0B3D91' }}>{d.isoRef}</div>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 800, color: semanticColor(d.score) }}>{d.score}%</td>
                      <td>{d.recommendation}</td>
                      <td style={{ textAlign: 'center', fontWeight: 700, whiteSpace: 'nowrap' }}>{horizon}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* 06 — Marco Metodológico */}
        <MethodologySection num="06" />

        {/* 07 — Anexo Técnico de Evidencias */}
        <div className="ray-doc-section ray-doc-break-before">
          <ChapterHeading
            num="07"
            title={`Anexo Técnico: Matriz Detallada de Respuestas y Evidencias (${records.length} registros)`}
            subtitle="Trazabilidad completa de los controles filtrados en el alcance actual con su ponderación y observación de auditoría."
          />

          <table className="ray-doc-table" style={{ fontSize: 9.5 }}>
            <thead>
              <tr>
                <th style={{ width: '14%' }}>Nivel / Evaluado</th>
                <th style={{ width: '18%' }}>Dominio &amp; ISO</th>
                <th style={{ width: '11%' }}>NIST / Tipo</th>
                <th style={{ width: '31%' }}>Control / Pregunta</th>
                <th style={{ width: '9%', textAlign: 'center' }}>Score</th>
                <th style={{ width: '17%' }}>Evidencia</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r, idx) => {
                const col = r.score !== null ? semanticColor(r.score) : '#64748B';
                const bg = r.score !== null ? semanticBg(r.score) : '#F1F5F9';
                return (
                  <tr key={`${r.evaluationId}-${r.questionId}-${idx}`}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{r.levelTier.split(' (')[0]}</div>
                      <div style={{ fontSize: 8.5, color: '#64748B' }}>{r.userName}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{r.thematicDomain}</div>
                      <div style={{ fontSize: 8.5, color: '#0B3D91' }}>{r.isoControlRef}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{r.nistFunction}</div>
                      <div style={{ fontSize: 8.5, color: '#64748B' }}>{r.controlType}</div>
                    </td>
                    <td>{r.questionText}</td>
                    <td style={{ textAlign: 'center' }}>
                      {r.score !== null ? (
                        <span style={{ padding: '1px 5px', background: bg, color: col, fontWeight: 800, whiteSpace: 'nowrap' }}>
                          {r.score}% ({r.normalizedValor}/5)
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td style={{ color: '#475569' }}>{r.comentario || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 08 — Formalización y Firmas */}
        <SignOffSection
          num="08"
          orgName={orgName}
          evaluatorName={evaluatorName}
          documentCode={documentCode}
        />
      </RayDocumentShell>
    </div>
  );
};
