import React, { useEffect, useMemo, useState } from 'react';
import Modal from './modal/Modal';
import dataService, { type Question } from '../services/dataService';

type Questionnaire = {
  id: string;
  name: string;
  active: boolean;
  aplica_nivel_bajo?: boolean;
  aplica_nivel_medio?: boolean;
  aplica_nivel_alto?: boolean;
};

type Props = {
  open: boolean;
  onClose: () => void;
  questionnaire: Questionnaire | null;
};

const QuestionnairePreviewModal: React.FC<Props> = ({ open, onClose, questionnaire }) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open || !questionnaire) return;
    let cancelled = false;
    setLoading(true);
    setSearch('');
    (async () => {
      try {
        const qs = await dataService.getQuestionsByControl(String(questionnaire.id));
        if (!cancelled) setQuestions(qs);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, questionnaire]);

  const filteredQuestions = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return questions;
    return questions.filter(
      (q) =>
        q.text.toLowerCase().includes(term) ||
        (q.dimension && q.dimension.toLowerCase().includes(term)) ||
        (q.peso != null && String(q.peso).includes(term))
    );
  }, [questions, search]);

  const byDimension = useMemo(() => {
    return filteredQuestions.reduce<Record<string, Question[]>>((acc, q) => {
      const dim = q.dimension || 'Preguntas del Cuestionario';
      if (!acc[dim]) acc[dim] = [];
      acc[dim].push(q);
      return acc;
    }, {});
  }, [filteredQuestions]);

  const dimensionKeys = useMemo(() => Object.keys(byDimension).sort(), [byDimension]);

  if (!questionnaire) return null;

  const nivelesLabel =
    [
      questionnaire.aplica_nivel_bajo && 'Bajo',
      questionnaire.aplica_nivel_medio && 'Medio',
      questionnaire.aplica_nivel_alto && 'Alto',
    ]
      .filter(Boolean)
      .join(', ') || 'Todos los niveles';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Vista Previa: ${questionnaire.name}`}
      width="min(1140px, 94vw)"
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
            Mostrando <strong>{filteredQuestions.length}</strong> de <strong>{questions.length}</strong> pregunta{questions.length !== 1 ? 's' : ''}
          </span>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Cerrar vista previa
          </button>
        </div>
      }
    >
      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>
          Cargando preguntas del formulario...
        </div>
      ) : questions.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)', fontStyle: 'italic' }}>
          Este formulario no tiene preguntas registradas aún.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Resumen superior + buscador rápido */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 16,
              padding: '14px 18px',
              background: 'var(--bg-page)',
              borderRadius: 10,
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.7 }}>
                  Total de preguntas
                </div>
                <div style={{ fontWeight: 800, fontSize: 20, color: 'var(--heading-primary)' }}>
                  {questions.length}
                </div>
              </div>
              <div style={{ width: 1, height: 32, background: 'var(--border)' }} />
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.7 }}>
                  Aplica a niveles
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                  {nivelesLabel}
                </div>
              </div>
              <div style={{ width: 1, height: 32, background: 'var(--border)' }} />
              <div>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: 0.7 }}>
                  Estado
                </div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 14,
                    color: questionnaire.active ? 'var(--success)' : 'var(--danger)',
                  }}
                >
                  {questionnaire.active ? 'Activo' : 'Inactivo'}
                </div>
              </div>
            </div>

            <div style={{ minWidth: 240, flex: '1 1 260px', maxWidth: 360 }}>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar pregunta o peso..."
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  color: 'var(--text-primary)',
                  fontSize: 13,
                  boxSizing: 'border-box',
                }}
              />
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: 'var(--muted)' }}>
              No se encontraron preguntas que coincidan con "{search}".
            </div>
          ) : (
            dimensionKeys.map((dim, dimIdx) => (
              <div
                key={dim}
                style={{
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  overflow: 'hidden',
                  background: 'var(--surface)',
                }}
              >
                {/* Cabecera de bloque */}
                <div
                  style={{
                    background: 'var(--btn-primary-bg)',
                    padding: '10px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: 'rgba(255,255,255,0.2)',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: 12,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {dimIdx + 1}
                  </span>
                  <span style={{ fontWeight: 700, color: '#FFFFFF', fontSize: 14 }}>{dim}</span>
                  <span
                    style={{
                      marginLeft: 'auto',
                      background: 'rgba(255,255,255,0.18)',
                      color: '#FFFFFF',
                      borderRadius: 999,
                      padding: '2px 10px',
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {byDimension[dim].length} pregunta{byDimension[dim].length !== 1 ? 's' : ''}
                  </span>
                </div>

                {/* Grilla responsiva (2 columnas en monitor amplio, 1 columna en pantallas pequeñas) */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
                    gap: 12,
                    padding: 14,
                    background: 'var(--bg-page)',
                  }}
                >
                  {byDimension[dim]
                    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
                    .map((q, idx) => (
                      <div
                        key={q.id}
                        style={{
                          display: 'flex',
                          gap: 12,
                          padding: '12px 14px',
                          borderRadius: 10,
                          border: '1px solid var(--border)',
                          background: 'var(--surface)',
                          alignItems: 'flex-start',
                        }}
                      >
                        <span
                          style={{
                            minWidth: 28,
                            height: 28,
                            borderRadius: 8,
                            background: 'var(--badge-soft-bg)',
                            color: 'var(--badge-soft-text)',
                            fontWeight: 800,
                            fontSize: 12,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {idx + 1}
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--text-primary)' }}>
                            {q.text}
                          </div>
                          {q.peso != null && (
                            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: '2px 8px',
                                  borderRadius: 999,
                                  background: 'var(--bg-page)',
                                  border: '1px solid var(--border)',
                                  color: 'var(--muted)',
                                }}
                              >
                                Peso: {q.peso}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </Modal>
  );
};

export default QuestionnairePreviewModal;
