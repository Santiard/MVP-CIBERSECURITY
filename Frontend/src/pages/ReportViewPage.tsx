import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import {
  RayIndividualReportDocument,
  type IndividualReportQuestion,
} from '../components/RayFormalReportDocument';
import { getReportByEvaluationId, type ReportDetail } from '../services/reportApi';

// ── Página Principal de Informe Oficial Corporativo RAY ──────────────────────
const ReportViewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [formTitle, setFormTitle] = useState<string>('Cuestionario ISO/IEC 27001');
  const [questions, setQuestions] = useState<IndividualReportQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    import('../services/evaluationApi')
      .then(async ({ getEvaluationById }) => {
        const dataService = (await import('../services/dataService')).default;
        const [rep, ev, forms] = await Promise.all([
          getReportByEvaluationId(id),
          getEvaluationById(id),
          dataService.getQuestionnaires().catch(() => []),
        ]);
        setReport(rep);

        const matchedForm = (forms as { id: string; name: string }[]).find(
          (f) => Number(f.id) === Number(ev.id_formulario)
        );
        const resolvedTitle = matchedForm?.name || `Formulario #${ev.id_formulario}`;
        setFormTitle(resolvedTitle);

        const qs = await dataService.getQuestionsByControl(String(ev.id_formulario));
        setQuestions(
          qs.map((q) => ({
            id: q.id,
            text: q.text,
            valor: ev.answers?.[q.id]?.valor !== undefined ? Number(ev.answers[q.id].valor) : undefined,
            comentario: ev.answers?.[q.id]?.comentario,
          }))
        );
      })
      .catch(() => setError('No se pudo cargar el reporte.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handlePrint = () => {
    const prevTitle = document.title;
    if (report) {
      document.title = `RAY_Informe_SGSI_${report.orgName.replace(/\s+/g, '_')}_Eval_${report.id}`;
    }
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 500);
  };

  return (
    <Layout>
      <div className="ray-doc-page-wrapper" style={{ padding: '16px 24px 40px', maxWidth: 1440, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
        {/* Barra de acciones solo visible en pantalla */}
        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 20,
            padding: '14px 18px',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            borderRadius: 10,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 19, color: 'var(--heading-primary)' }}>
              Informe Ejecutivo Oficial RAY (Formato Editorial A4)
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--muted)' }}>
              Vista previa exacta del PDF corporativo: incluye portada full-bleed, encabezado y pie repetitivo RAY, y suprime automáticamente la URL y marcas del navegador.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {report && (
              <Link
                to={`/results-dashboard/${report.id}`}
                className="btn"
                style={{ textDecoration: 'none' }}
              >
                Abrir en Power BI
              </Link>
            )}
            <button type="button" className="btn btn-primary" onClick={handlePrint}>
              Exportar / Imprimir PDF Oficial RAY
            </button>
          </div>
        </div>

        {loading && (
          <div className="card no-print" style={{ padding: 32, textAlign: 'center', color: 'var(--muted)' }}>
            Maquetando informe ejecutivo oficial RAY...
          </div>
        )}
        {error && (
          <div className="card no-print" style={{ padding: 24, color: 'var(--danger)' }}>
            {error}
          </div>
        )}

        {report && (
          <RayIndividualReportDocument
            report={report}
            formTitle={formTitle}
            questions={questions}
            preview
          />
        )}
      </div>
    </Layout>
  );
};

export default ReportViewPage;
