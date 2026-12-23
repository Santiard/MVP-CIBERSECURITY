import React from 'react';
import rayLogo from '../images/logoRAY.svg';

type HeaderProps = {
  title: string;
  subtitle?: string;
  orgName: string;
  scopeLabel?: string;
  evaluatorName?: string;
  reportDate?: string;
  documentCode?: string;
  className?: string;
};

/**
 * Encabezado corporativo oficial de RAY: Cyber-Madurez Core para informes ejecutivos e impresión PDF.
 */
export const RayReportHeader: React.FC<HeaderProps> = ({
  title,
  subtitle = 'Informe Técnico y Ejecutivo de Madurez en Ciberseguridad — ISO/IEC 27001:2022 · ISO/IEC 27002 · NIST CSF · OSINT',
  orgName,
  scopeLabel,
  evaluatorName,
  reportDate,
  documentCode,
  className = '',
}) => {
  const generatedAt = new Date().toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div
      className={`ray-report-header print-avoid-break ${className}`.trim()}
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderTop: '6px solid #0B3D91',
        borderRadius: 12,
        overflow: 'hidden',
      }}
    >
      {/* Banda superior corporativa RAY */}
      <div
        style={{
          background: 'linear-gradient(135deg, #031029 0%, #0B3D91 65%, #1976D2 100%)',
          color: '#FFFFFF',
          padding: '22px 26px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 12,
              background: '#FFFFFF',
              padding: 6,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}
          >
            <img
              src={rayLogo}
              alt="Logo RAY: Cyber-Madurez Core"
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
          <div>
            <div
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: 1.4,
                textTransform: 'uppercase',
                color: '#7DD3FC',
                marginBottom: 4,
              }}
            >
              RAY: CYBER-MADUREZ CORE · PLATAFORMA DE AUDITORÍA SGSI
            </div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2 }}>
              {title}
            </h1>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.86)', marginTop: 4 }}>
              {subtitle}
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              display: 'inline-block',
              padding: '4px 10px',
              borderRadius: 6,
              background: 'rgba(239,68,68,0.2)',
              border: '1px solid rgba(252,165,165,0.55)',
              color: '#FECACA',
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: 1,
              textTransform: 'uppercase',
              marginBottom: 6,
            }}
          >
            CONFIDENCIAL · USO EJECUTIVO
          </div>
          {documentCode && (
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)', fontWeight: 600 }}>
              Ref. Documento: {documentCode}
            </div>
          )}
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)' }}>
            Emitido el {generatedAt}
          </div>
        </div>
      </div>

      {/* Metadatos estructurados del informe */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 12,
          padding: '14px 26px',
          background: 'var(--bg-page)',
          borderTop: '1px solid var(--border)',
        }}
      >
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.6 }}>
            Organización Evaluada
          </div>
          <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)', marginTop: 2 }}>
            {orgName}
          </div>
        </div>
        {scopeLabel && (
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.6 }}>
              Alcance del Diagnóstico
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
              {scopeLabel}
            </div>
          </div>
        )}
        {evaluatorName && (
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.6 }}>
              Evaluador / Auditor Responsable
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
              {evaluatorName}
            </div>
          </div>
        )}
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.6 }}>
            Fecha de Evaluación
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
            {reportDate || generatedAt}
          </div>
        </div>
      </div>
    </div>
  );
};

type FooterProps = {
  orgName: string;
  evaluatorName?: string;
  className?: string;
};

/**
 * Pie de página corporativo RAY con cuadro de firmas formales y cláusula de confidencialidad.
 */
export const RayReportFooter: React.FC<FooterProps> = ({
  orgName,
  evaluatorName = 'Evaluador Asignado',
  className = '',
}) => {
  const timestamp = new Date().toLocaleString('es-CO');

  return (
    <div
      className={`ray-report-footer print-avoid-break ${className}`.trim()}
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '22px 26px',
        marginTop: 8,
      }}
    >
      {/* Bloque formal de firmas para entrega de auditoría */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 32,
          marginBottom: 22,
          paddingBottom: 18,
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div style={{ textAlign: 'center', paddingTop: 28 }}>
          <div style={{ borderTop: '1px solid var(--muted)', width: '80%', margin: '0 auto 8px' }} />
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{evaluatorName}</div>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>Auditor / Evaluador Responsable · RAY</div>
        </div>
        <div style={{ textAlign: 'center', paddingTop: 28 }}>
          <div style={{ borderTop: '1px solid var(--muted)', width: '80%', margin: '0 auto 8px' }} />
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>Representante de {orgName}</div>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>Recibido y Revisión por la Dirección (ISO 27001 Cl. 9.3)</div>
        </div>
      </div>

      {/* Pie de marca y nota metodológica */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img src={rayLogo} alt="RAY" style={{ width: 28, height: 28, objectFit: 'contain' }} />
          <div>
            <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-primary)' }}>
              RAY: Cyber-Madurez Core — Plataforma de Evaluación ISO/IEC 27001:2022
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>
              Documento confidencial generado el {timestamp}. Su metodología toma como referencia ISO/IEC 27001:2022, ISO/IEC 27002:2022, ISO/IEC 27004:2016, NIST CSF 2.0 y OSINT 2019; no sustituye una certificación oficial acreditada.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
