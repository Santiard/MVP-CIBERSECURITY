import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import {
  getControls,
  createControl,
  updateControl,
  deleteControl,
  Control,
  getDimensions,
  Dimension,
} from '../services/dataService';
import editIcon from '../images/edit.svg';
import deleteIcon from '../images/icons8-basura-llena(1).svg';

export const ControlsPage: React.FC = () => {
  const [controls, setControls] = useState<Control[]>([]);
  const [dimensions, setDimensions] = useState<Dimension[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [recAlta, setRecAlta] = useState('');
  const [recMedia, setRecMedia] = useState('');
  const [recBaja, setRecBaja] = useState('');
  const [activo, setActivo] = useState(true);
  const [selectedDims, setSelectedDims] = useState<number[]>([]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ctrlsData, dimsData] = await Promise.all([getControls(), getDimensions()]);
      setControls(Array.isArray(ctrlsData) ? ctrlsData : []);
      setDimensions(Array.isArray(dimsData) ? dimsData : []);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Error al cargar los datos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchData();
  }, []);

  const handleOpenModal = (ctrl?: Control) => {
    if (ctrl) {
      setEditingId(ctrl.id_control);
      setNombre(ctrl.nombre);
      setDescripcion(ctrl.descripcion);
      setRecAlta(ctrl.rec_alta || '');
      setRecMedia(ctrl.rec_media || '');
      setRecBaja(ctrl.rec_baja || '');
      setActivo(ctrl.activo);
      setSelectedDims((ctrl.dimensiones || []).map((d) => d.id_dimension));
    } else {
      setEditingId(null);
      setNombre('');
      setDescripcion('');
      setRecAlta('');
      setRecMedia('');
      setRecBaja('');
      setActivo(true);
      setSelectedDims([]);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => setIsModalOpen(false);

  const toggleDimension = (id: number) => {
    setSelectedDims((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      nombre,
      descripcion,
      activo,
      rec_alta: recAlta,
      rec_media: recMedia,
      rec_baja: recBaja,
      dimensiones_ids: selectedDims,
    };
    try {
      if (editingId) {
        await updateControl(editingId, payload);
      } else {
        await createControl(payload);
      }
      setIsModalOpen(false);
      void fetchData();
    } catch (err: any) {
      alert('Error al guardar control: ' + err.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Eliminar este control?')) return;
    try {
      await deleteControl(id);
      void fetchData();
    } catch (err: any) {
      alert('Error al eliminar control: ' + err.message);
    }
  };

  const groupedDimensions = dimensions.reduce((acc, dim) => {
    if (!acc[dim.categoria]) acc[dim.categoria] = [];
    acc[dim.categoria].push(dim);
    return acc;
  }, {} as Record<string, Dimension[]>);

  return (
    <Layout>
      <div style={{ padding: 24, maxWidth: 1200, margin: '0 auto' }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ margin: 0 }}>Gestión de Controles ISO</h2>
            <button onClick={() => handleOpenModal()} className="btn btn-primary">
              Crear Control
            </button>
          </div>

          {loading && <p style={{ color: 'var(--muted)' }}>Cargando controles...</p>}
          {error && <p style={{ color: 'var(--danger)' }}>{error}</p>}

          {!loading && !error && (
            <div className="table-responsive-container">
              <table className="table-responsive">
                <thead>
                  <tr>
                    <th>Control</th>
                    <th>Dimensiones</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {controls.map((ctrl) => (
                    <tr key={ctrl.id_control}>
                      <td style={{ textAlign: 'left' }}>
                        <div style={{ fontWeight: 600 }}>{ctrl.nombre}</div>
                        <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>{ctrl.descripcion}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'center' }}>
                          {(ctrl.dimensiones || []).map((d) => (
                            <span
                              key={d.id_dimension}
                              style={{
                                background: 'var(--bg-page)',
                                border: '1px solid var(--border)',
                                fontSize: 11,
                                padding: '2px 8px',
                                borderRadius: 999,
                              }}
                              title={d.categoria}
                            >
                              {d.nombre}
                            </span>
                          ))}
                          {(!ctrl.dimensiones || ctrl.dimensiones.length === 0) && (
                            <span style={{ color: 'var(--muted)', fontSize: 12 }}>Sin dimensiones</span>
                          )}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: 12,
                            fontWeight: 600,
                            background: ctrl.activo ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.1)',
                            color: ctrl.activo ? 'var(--success)' : 'var(--danger)',
                          }}
                        >
                          {ctrl.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                        <div className="table-actions">
                          <button
                            type="button"
                            onClick={() => handleOpenModal(ctrl)}
                            className="btn btn-icon"
                            title="Editar"
                            aria-label="Editar control"
                          >
                            <img src={editIcon} alt="Editar" width={18} height={18} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(ctrl.id_control)}
                            className="btn btn-icon btn-danger"
                            title="Eliminar"
                            aria-label="Eliminar control"
                          >
                            <img src={deleteIcon} alt="Eliminar" width={18} height={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {controls.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--muted)' }}>
                        No hay controles registrados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {isModalOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(2,6,23,0.55)',
              zIndex: 9999,
              padding: 20,
            }}
          >
            <div
              className="card"
              style={{
                width: 'min(1220px, 95vw)',
                maxHeight: '92vh',
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--surface)',
                color: 'var(--text-primary)',
                padding: 0,
                borderRadius: 12,
                overflow: 'hidden',
              }}
            >
              {/* Header fijo del modal */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '18px 24px',
                  borderBottom: '1px solid var(--border)',
                  background: 'var(--surface)',
                }}
              >
                <h3 style={{ margin: 0, fontSize: 19 }}>
                  {editingId ? 'Editar Control ISO' : 'Nuevo Control ISO'}
                </h3>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--muted)',
                    fontSize: 24,
                    lineHeight: 1,
                    cursor: 'pointer',
                  }}
                  aria-label="Cerrar"
                >
                  &times;
                </button>
              </div>

              {/* Contenido horizontal en 2 columnas para aprovechar el ancho de PC */}
              <form
                onSubmit={handleSave}
                style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}
              >
                <div
                  style={{
                    padding: '20px 24px',
                    overflowY: 'auto',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))',
                    gap: 24,
                    alignItems: 'start',
                  }}
                >
                  {/* Columna Izquierda: Datos Generales y Recomendaciones */}
                  <div style={{ display: 'grid', gap: 14 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                        Nombre del Control *
                      </label>
                      <input
                        type="text"
                        required
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: '1px solid var(--border)',
                          boxSizing: 'border-box',
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                        Descripción *
                      </label>
                      <textarea
                        required
                        value={descripcion}
                        onChange={(e) => setDescripcion(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '10px 12px',
                          borderRadius: 8,
                          border: '1px solid var(--border)',
                          boxSizing: 'border-box',
                          fontFamily: 'inherit',
                          resize: 'vertical',
                        }}
                        rows={3}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
                      <div>
                        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                          Recomendación Alta (Brecha Crítica)
                        </label>
                        <textarea
                          value={recAlta}
                          onChange={(e) => setRecAlta(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: 8,
                            border: '1px solid var(--border)',
                            boxSizing: 'border-box',
                            fontFamily: 'inherit',
                            resize: 'vertical',
                          }}
                          rows={2}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                          Recomendación Media (Mejora)
                        </label>
                        <textarea
                          value={recMedia}
                          onChange={(e) => setRecMedia(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: 8,
                            border: '1px solid var(--border)',
                            boxSizing: 'border-box',
                            fontFamily: 'inherit',
                            resize: 'vertical',
                          }}
                          rows={2}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                          Recomendación Baja (Mantenimiento)
                        </label>
                        <textarea
                          value={recBaja}
                          onChange={(e) => setRecBaja(e.target.value)}
                          style={{
                            width: '100%',
                            padding: '9px 12px',
                            borderRadius: 8,
                            border: '1px solid var(--border)',
                            boxSizing: 'border-box',
                            fontFamily: 'inherit',
                            resize: 'vertical',
                          }}
                          rows={2}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
                        <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} />
                        Control Activo
                      </label>
                    </div>
                  </div>

                  {/* Columna Derecha: Dimensiones ISO Asignadas */}
                  <div
                    style={{
                      background: 'var(--bg-page)',
                      border: '1px solid var(--border)',
                      borderRadius: 10,
                      padding: 18,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <h4 style={{ margin: 0, fontSize: 15 }}>Dimensiones ISO 27002 Asignadas</h4>
                      <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 600 }}>
                        {selectedDims.length} seleccionadas
                      </span>
                    </div>
                    {Object.entries(groupedDimensions).map(([cat, dims]) => (
                      <div key={cat} style={{ marginBottom: 14 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, color: 'var(--heading-accent)', textTransform: 'uppercase', letterSpacing: 0.4 }}>
                          {cat}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          {dims.map((d) => {
                            const checked = selectedDims.includes(d.id_dimension);
                            return (
                              <label
                                key={d.id_dimension}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 6,
                                  background: checked ? 'var(--badge-soft-bg)' : 'var(--surface)',
                                  color: checked ? 'var(--badge-soft-text)' : 'var(--text-primary)',
                                  border: checked ? '1px solid var(--blue-500)' : '1px solid var(--border)',
                                  padding: '5px 10px',
                                  borderRadius: 6,
                                  cursor: 'pointer',
                                  fontSize: 12,
                                  fontWeight: checked ? 700 : 500,
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleDimension(d.id_dimension)}
                                />
                                <span>{d.nombre}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer fijo del modal */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: 10,
                    padding: '14px 24px',
                    borderTop: '1px solid var(--border)',
                    background: 'var(--bg-page)',
                  }}
                >
                  <button type="button" onClick={handleCloseModal} className="btn">
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Guardar
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};
