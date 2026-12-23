import React, { useCallback, useEffect, useState, useRef } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Layout from "../components/Layout";
import BackButton from "../components/BackButton";
import Modal from "../components/modal/Modal";
import dataService, { type Question } from "../services/dataService";
import {
  getEvaluationById,
  patchEvaluation,
  type AnswerValue,
  type EvaluationDetail,
} from "../services/evaluationApi";
import { useAlert } from "../components/alerts/AlertProvider";
import viewIcon from "../images/ojo.svg";
import saveIcon from "../images/guardar.svg";
import checkIcon from "../images/listo.svg";
import { getCurrentRole, getStoredAuthUser } from "../utils/auth";
import { isStaffRole } from "../utils/roleAccess";
import { registerNavigationGuard } from "../utils/navigationGuard";

const EvaluationWorkflowPage: React.FC = () => {
  const { showAlert } = useAlert();
  const navigate = useNavigate();
  const { evaluationId } = useParams<{ evaluationId: string }>();
  const idNum = evaluationId ? Number(evaluationId) : NaN;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingBeforeExit, setSavingBeforeExit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<"saved" | "finalized" | null>(null);

  const [evaluation, setEvaluation] = useState<EvaluationDetail | null>(null);
  const [questionsFlat, setQuestionsFlat] = useState<{ controlName: string; question: Question }[]>([]);
  const [answersForm, setAnswersForm] = useState<Record<string, { valor: string; comentario: string }>>({});
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const autoSaveTimer = useRef<number | null>(null);
  const lastSavedAnswers = useRef<Record<string, { valor: string; comentario: string }>>({});
  const initializedAnswersRef = useRef(false);
  const questionCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const commentInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const pendingExitActionRef = useRef<(() => void) | null>(null);
  const allowExitRef = useRef(false);
  const guardPushedRef = useRef(false);
  const [autoSaving, setAutoSaving] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [hasSessionEdits, setHasSessionEdits] = useState(false);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);

  const authRole = getCurrentRole();
  const authUser = getStoredAuthUser();
  const isStaff = isStaffRole(authRole);

  const getQuestionValor = (qId: string): number => {
    const localValor = answersForm[qId]?.valor;
    if (localValor !== undefined && String(localValor).trim() !== "") {
      const n = Number(localValor);
      return Number.isNaN(n) ? 0 : n;
    }
    const savedValor = evaluation?.answers?.[qId]?.valor;
    if (savedValor !== undefined && String(savedValor).trim() !== "") {
      const n = Number(savedValor);
      return Number.isNaN(n) ? 0 : n;
    }
    return 0;
  };

  const getQuestionComment = (qId: string): string => {
    if (answersForm[qId] !== undefined) return answersForm[qId].comentario ?? "";
    return evaluation?.answers?.[qId]?.comentario ?? "";
  };

  const totalQuestions = questionsFlat.length;
  const answeredCount = questionsFlat.filter(({ question: q }) => {
    const v = getQuestionValor(q.id);
    return v >= 1 && v <= 5;
  }).length;
  const missingJustificationQuestions = !isStaff
    ? questionsFlat.filter(({ question: q }) => {
        const v = getQuestionValor(q.id);
        const c = getQuestionComment(q.id).trim();
        return v >= 1 && v < 5 && c.length === 0;
      })
    : [];
  const missingJustificationCount = missingJustificationQuestions.length;
  const completedCount = !isStaff
    ? Math.max(0, answeredCount - missingJustificationCount)
    : answeredCount;
  const pendingCount = Math.max(0, totalQuestions - answeredCount);
  const progressPercent = totalQuestions === 0 ? 0 : Math.round((completedCount / totalQuestions) * 100);
  const canFinalizeEvaluation =
    totalQuestions > 0 && pendingCount === 0 && (isStaff || missingJustificationCount === 0);

  const scrollToQuestion = (qId: string) => {
    const cardEl = questionCardRefs.current[qId];
    if (cardEl) {
      cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    setTimeout(() => {
      commentInputRefs.current[qId]?.focus();
    }, 300);
  };

  const estadoLower = (evaluation?.estado ?? "").trim().toLowerCase();
  const isResolved =
    estadoLower.includes("final") || estadoLower.includes("complet");

  // Una vez finalizada en su totalidad, la evaluación queda cerrada y en solo lectura para todos los roles (integridad de auditoría)
  const isLockedForCurrentUser = isResolved;

  const isAssignee =
    evaluation != null && authUser != null && Number(authUser.id) === evaluation.id_usuario;
  const canRespondToQuestionnaire = (authRole?.startsWith("user") && isAssignee) || isStaff;

  const loadBase = useCallback(async () => {
    if (!Number.isFinite(idNum)) return;
    setLoading(true);
    setError(null);
    try {
      const ev = await getEvaluationById(idNum);
      setEvaluation(ev);

      const qs2 = await dataService.getQuestionsByControl(String(ev.id_formulario));
      const pairs = qs2.map((q) => ({ controlName: q.dimension || "Control ISO 27001", question: q }));
      setQuestionsFlat(pairs);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar la evaluación");
    } finally {
      setLoading(false);
    }
  }, [idNum]);

  useEffect(() => {
    void loadBase();
  }, [loadBase]);

  useEffect(() => {
    if (!canRespondToQuestionnaire || questionsFlat.length === 0 || !evaluation) return;
    setAnswersForm((prev) => {
      const next = { ...prev };
      for (const { question: q } of questionsFlat) {
        if (next[q.id] !== undefined) continue;
        const a = evaluation.answers[q.id];
        next[q.id] = {
          valor: a?.valor != null && !Number.isNaN(a.valor) ? String(a.valor) : "",
          comentario: a?.comentario ?? "",
        };
      }
      if (!initializedAnswersRef.current) {
        lastSavedAnswers.current = JSON.parse(JSON.stringify(next));
        initializedAnswersRef.current = true;
      }
      return next;
    });
  }, [questionsFlat, evaluation, canRespondToQuestionnaire]);

  const hasUnsavedChanges =
    initializedAnswersRef.current &&
    JSON.stringify(answersForm) !== JSON.stringify(lastSavedAnswers.current);

  const shouldProtectExit =
    !loading &&
    Boolean(evaluation) &&
    canRespondToQuestionnaire &&
    !isLockedForCurrentUser &&
    !successMessage &&
    (!isResolved || hasUnsavedChanges || hasSessionEdits);

  // Protección integral contra salida accidental mientras se responde el cuestionario
  useEffect(() => {
    if (!shouldProtectExit) {
      registerNavigationGuard(null);
      return;
    }

    allowExitRef.current = false;

    const triggerLeavePrompt = (proceed: () => void) => {
      if (allowExitRef.current) {
        proceed();
        return;
      }
      pendingExitActionRef.current = proceed;
      setLeaveModalOpen(true);
    };

    // 1. Botones programáticos (Layout Volver, BackButton, Sidebar Salir)
    registerNavigationGuard(triggerLeavePrompt);

    // 2. Cierre de pestaña, recarga F5 o cambio manual de URL
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (allowExitRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);

    // 3. Cualquier enlace <Link>/<NavLink>/<a> del menú lateral o la página
    const handleDocumentClick = (e: MouseEvent) => {
      if (allowExitRef.current) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;

      const resolved = new URL(anchor.href, window.location.origin);
      const currentFull = `${window.location.pathname}${window.location.search}`;
      const targetFull = `${resolved.pathname}${resolved.search}`;
      if (resolved.origin === window.location.origin && targetFull === currentFull) return;

      e.preventDefault();
      e.stopPropagation();

      if (resolved.origin === window.location.origin) {
        triggerLeavePrompt(() => navigate(targetFull));
      } else {
        triggerLeavePrompt(() => {
          window.location.href = resolved.href;
        });
      }
    };
    document.addEventListener("click", handleDocumentClick, true);

    // 4. Botón Atrás del navegador (popstate)
    if (!guardPushedRef.current) {
      window.history.pushState({ rayEvalGuard: true }, "", window.location.href);
      guardPushedRef.current = true;
    }
    const handlePopState = () => {
      if (allowExitRef.current) return;
      window.history.pushState({ rayEvalGuard: true }, "", window.location.href);
      triggerLeavePrompt(() => {
        window.history.go(-2);
      });
    };
    window.addEventListener("popstate", handlePopState);

    return () => {
      registerNavigationGuard(null);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("popstate", handlePopState);
    };
  }, [shouldProtectExit, navigate]);

  const confirmLeaveWithoutSaving = () => {
    allowExitRef.current = true;
    registerNavigationGuard(null);
    setLeaveModalOpen(false);
    const action = pendingExitActionRef.current;
    pendingExitActionRef.current = null;
    if (action) action();
  };

  const confirmSaveDraftAndLeave = async () => {
    setSavingBeforeExit(true);
    try {
      await saveAnswersPartial();
      lastSavedAnswers.current = JSON.parse(JSON.stringify(answersForm));
      allowExitRef.current = true;
      registerNavigationGuard(null);
      setLeaveModalOpen(false);
      const action = pendingExitActionRef.current;
      pendingExitActionRef.current = null;
      if (action) action();
    } finally {
      setSavingBeforeExit(false);
    }
  };

  const cancelLeavePrompt = () => {
    pendingExitActionRef.current = null;
    setLeaveModalOpen(false);
  };

  const handleSaveAnswers = async (mode: "auto" | "draft" = "auto") => {
    if (!Number.isFinite(idNum) || !evaluation) return;
    if (!canRespondToQuestionnaire) return;
    if (isLockedForCurrentUser) return;

    const wantsFinalize = mode !== "draft" && pendingCount === 0;

    // Para usuarios de organización, no se permite finalizar si faltan justificaciones en respuestas != 5
    if (!isStaff && wantsFinalize && missingJustificationQuestions.length > 0) {
      setSubmitAttempted(true);
      const firstMissing = missingJustificationQuestions[0].question;
      const msg =
        missingJustificationQuestions.length === 1
          ? "No se puede finalizar la evaluación: falta explicar el motivo en 1 pregunta con calificación diferente a 5."
          : `No se puede finalizar la evaluación: falta explicar el motivo en ${missingJustificationQuestions.length} preguntas con calificación diferente a 5.`;
      setError(msg);
      showAlert({
        type: "warning",
        title: "Justificación obligatoria pendiente",
        message: msg,
      });
      scrollToQuestion(firstMissing.id);
      return;
    }

    if (wantsFinalize) {
      setSubmitAttempted(false);
    }
    setSaving(true);
    setError(null);
    try {
      const merged: Record<string, AnswerValue> = { ...evaluation.answers };
      for (const { question: q } of questionsFlat) {
        const row = answersForm[q.id] ?? { valor: "", comentario: "" };
        const vStr = row.valor.trim();
        const valor = vStr === "" ? undefined : Number(vStr);
        const comentario = row.comentario.trim() === "" ? undefined : row.comentario.trim();
        if (valor !== undefined && (Number.isNaN(valor) || valor < 1 || valor > 5)) {
          throw new Error(`La pregunta "${q.text.slice(0, 48)}…" requiere un valor entre 1 y 5 o vacío.`);
        }
        if (valor !== undefined || comentario !== undefined) {
          merged[q.id] = { valor, comentario };
        } else {
          delete merged[q.id];
        }
      }
      const allAnswered = questionsFlat.every(({ question: q }) => {
        const v = merged[q.id]?.valor;
        return v !== undefined && Number(v) >= 1;
      });
      const allJustified =
        isStaff ||
        questionsFlat.every(({ question: q }) => {
          const entry = merged[q.id];
          if (!entry || entry.valor === undefined) return true;
          if (Number(entry.valor) === 5) return true;
          return Boolean(entry.comentario && entry.comentario.trim().length > 0);
        });
      const shouldFinalize = mode !== "draft" && allAnswered && allJustified;
      const newEstado = shouldFinalize ? "Finalizada" : "En progreso";
      const updated = await patchEvaluation(idNum, {
        answers: merged,
        estado: newEstado,
      });
      setEvaluation(updated);
      lastSavedAnswers.current = JSON.parse(JSON.stringify(answersForm));
      setHasSessionEdits(false);
      setLastSavedAt(new Date().toLocaleString("es-CO"));

      if (shouldFinalize) {
        setSuccessMessage("finalized");
      } else {
        setSuccessMessage("saved");
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Error al guardar respuestas";
      setError(msg);
      showAlert({
        type: "error",
        title: "Error",
        message: msg,
      });
    } finally {
      setSaving(false);
    }
  };

  // Partial autosave (debounced) — saves answers but does NOT finalize the evaluation
  const saveAnswersPartial = async () => {
    if (!Number.isFinite(idNum) || !evaluation) return;
    if (!canRespondToQuestionnaire) return;
    if (isLockedForCurrentUser) return;
    const merged: Record<string, AnswerValue> = { ...evaluation.answers };
    for (const { question: q } of questionsFlat) {
      const row = answersForm[q.id] ?? { valor: "", comentario: "" };
      const vStr = row.valor.trim();
      const valor = vStr === "" ? undefined : Number(vStr);
      const comentario = row.comentario.trim() === "" ? undefined : row.comentario.trim();
      if (valor !== undefined && (Number.isNaN(valor) || valor < 1 || valor > 5)) {
        setError(`La pregunta "${q.text.slice(0, 48)}…" requiere un valor entre 1 y 5 o vacío.`);
        return;
      }
      if (valor !== undefined || comentario !== undefined) {
        merged[q.id] = { valor, comentario };
      } else {
        delete merged[q.id];
      }
    }
    setAutoSaving(true);
    try {
      const updated = await patchEvaluation(idNum, {
        answers: merged,
        estado: isResolved ? evaluation.estado : "En progreso",
      });
      setEvaluation(updated);
      lastSavedAnswers.current = JSON.parse(JSON.stringify(answersForm));
      setHasSessionEdits(false);
      setLastSavedAt(new Date().toLocaleString("es-CO"));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al auto-guardar respuestas");
    } finally {
      setAutoSaving(false);
    }
  };

  useEffect(() => {
    if (!canRespondToQuestionnaire || isLockedForCurrentUser || questionsFlat.length === 0) {
      if (autoSaveTimer.current) {
        window.clearInterval(autoSaveTimer.current);
        autoSaveTimer.current = null;
      }
      return;
    }

    autoSaveTimer.current = window.setInterval(() => {
      const hasChanges = JSON.stringify(answersForm) !== JSON.stringify(lastSavedAnswers.current);
      if (hasChanges) {
        lastSavedAnswers.current = JSON.parse(JSON.stringify(answersForm));
        void saveAnswersPartial();
      }
    }, 5000) as unknown as number;

    return () => {
      if (autoSaveTimer.current) {
        window.clearInterval(autoSaveTimer.current);
        autoSaveTimer.current = null;
      }
    };
  }, [canRespondToQuestionnaire, isLockedForCurrentUser, questionsFlat, answersForm]);

  if (!Number.isFinite(idNum)) {
    return (
      <Layout>
        <div style={{ padding: 24 }}>
          <p>Identificador de evaluación no válido.</p>
          <Link to={isStaff ? "/asignaciones" : "/evaluations"}>Volver</Link>
        </div>
      </Layout>
    );
  }

  // Si un usuario de empresa intenta entrar por URL a una evaluación que ya fue finalizada
  if (!loading && evaluation && !isStaff && isResolved && !successMessage) {
    return (
      <Layout>
        <div style={{ padding: 24 }}>
          <div className="card" style={{ maxWidth: 620, margin: "40px auto", padding: 32, textAlign: "center" }}>
            <div style={{ marginBottom: 16 }}>
              <img src={checkIcon} alt="Completada" width={56} height={56} />
            </div>
            <h2 style={{ margin: "0 0 10px 0", color: "var(--success)" }}>
              Evaluación Completada y Entregada
            </h2>
            <p style={{ fontSize: 15, color: "var(--muted)", lineHeight: 1.5, marginBottom: 24 }}>
              Este cuestionario ya fue respondido en su totalidad (100%) y entregado de manera confidencial al evaluador asignado a tu organización. Las respuestas se encuentran cerradas y no admiten modificaciones posteriores.
            </p>
            <Link to="/evaluations" className="btn btn-primary" style={{ textDecoration: "none", padding: "10px 22px" }}>
              Volver a Mis Evaluaciones
            </Link>
          </div>
        </div>
      </Layout>
    );
  }

  // Modo Overview (Solo lectura) para Evaluador / Administrador cuando la evaluación ya está finalizada
  if (!loading && evaluation && isStaff && isResolved && !successMessage) {
    const scoredValues = questionsFlat
      .map(({ question: q }) => getQuestionValor(q.id))
      .filter((v) => v >= 1 && v <= 5);
    const avgScore =
      scoredValues.length > 0
        ? Math.round((scoredValues.reduce((acc, v) => acc + v * 20, 0) / scoredValues.length))
        : 0;
    const commentedCount = questionsFlat.filter(({ question: q }) => getQuestionComment(q.id).trim().length > 0).length;

    const scoreBadgeColor = (v: number) => {
      if (v >= 4) return "#16a34a";
      if (v === 3) return "#2563eb";
      if (v === 2) return "#d97706";
      return "#dc2626";
    };

    return (
      <Layout>
        <div style={{ padding: 24 }}>
          {/* Cabecera del Overview */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              marginBottom: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
              <BackButton fallback="/evaluations" />
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <h2 style={{ margin: 0 }}>Overview de Evaluación #{idNum}</h2>
                  <span
                    style={{
                      padding: "3px 10px",
                      borderRadius: 999,
                      background: "rgba(22, 163, 74, 0.14)",
                      color: "var(--success)",
                      fontSize: 12,
                      fontWeight: 800,
                    }}
                  >
                    Finalizada · Solo lectura
                  </span>
                </div>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted)" }}>
                  Esta evaluación fue completada en su totalidad y permanece cerrada para preservar la integridad de los resultados.
                </p>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Link to={`/reports/${idNum}/report`} className="btn" style={{ textDecoration: "none" }}>
                Informe PDF Oficial RAY
              </Link>
              <Link to={`/reports/${idNum}`} className="btn" style={{ textDecoration: "none" }}>
                Resumen de Reporte
              </Link>
              <Link to={`/results-dashboard/${idNum}`} className="btn btn-primary" style={{ textDecoration: "none" }}>
                Analizar en Power BI
              </Link>
            </div>
          </div>

          {/* Franja de resumen del Overview */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 14,
              marginBottom: 20,
            }}
          >
            <div className="card" style={{ padding: 16, borderTop: "4px solid var(--success)" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Estado</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "var(--success)", marginTop: 4 }}>
                {evaluation.estado || "Finalizada"}
              </div>
            </div>
            <div className="card" style={{ padding: 16, borderTop: "4px solid var(--blue-500)" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Cobertura</div>
              <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>
                {answeredCount} / {totalQuestions} preguntas
              </div>
            </div>
            <div className="card" style={{ padding: 16, borderTop: "4px solid var(--heading-accent)" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Promedio Simple</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: "var(--heading-accent)", marginTop: 4 }}>
                {avgScore}%
              </div>
            </div>
            <div className="card" style={{ padding: 16, borderTop: "4px solid #d97706" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)", textTransform: "uppercase" }}>Justificaciones / Evidencias</div>
              <div style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>
                {commentedCount} registradas
              </div>
            </div>
          </div>

          {/* Detalle de respuestas registradas en modo solo lectura */}
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0 }}>Respuestas y Justificaciones Registradas</h3>
                <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--muted)" }}>
                  Vista de auditoría bloqueada contra cambios (fecha de evaluación: {evaluation.fecha || "—"}).
                </p>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {questionsFlat.map(({ controlName, question: q }, index) => {
                const v = getQuestionValor(q.id);
                const comment = getQuestionComment(q.id).trim();
                const col = v >= 1 ? scoreBadgeColor(v) : "var(--muted)";
                return (
                  <div
                    key={q.id}
                    style={{
                      padding: "14px 16px",
                      borderRadius: 10,
                      border: "1px solid var(--border)",
                      background: "var(--bg-page)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)" }}>
                        Pregunta #{index + 1} · {controlName}
                      </span>
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: 999,
                          background: v >= 1 ? `${col}1c` : "var(--surface)",
                          color: col,
                          fontSize: 12,
                          fontWeight: 800,
                        }}
                      >
                        {v >= 1 ? `Calificación: ${v}/5 (${v * 20}%)` : "Sin calificación"}
                      </span>
                    </div>

                    <div style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.45, color: "var(--text-primary)" }}>
                      {q.text}
                    </div>

                    <div
                      style={{
                        padding: "9px 12px",
                        borderRadius: 8,
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        fontSize: 13,
                        color: comment ? "var(--text-primary)" : "var(--muted)",
                      }}
                    >
                      <strong style={{ fontSize: 11.5, color: "var(--muted)", textTransform: "uppercase", marginRight: 8 }}>
                        Justificación / Evidencia:
                      </strong>
                      {comment || "Sin comentario registrado."}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  // Pantalla de confirmación tras guardar avance o finalizar
  if (successMessage) {
    const isFinalized = successMessage === "finalized";
    return (
      <Layout>
        <div style={{ padding: 24 }}>
          <div style={{ maxWidth: 600, margin: "0 auto", textAlign: "center", marginTop: 40 }}>
            <div style={{ marginBottom: 24 }}>
              <img
                src={isFinalized ? checkIcon : saveIcon}
                alt={isFinalized ? "Éxito" : "Guardado"}
                width={64}
                height={64}
                style={{ opacity: 0.9 }}
              />
            </div>
            <h2
              style={{
                fontSize: 32,
                fontWeight: 700,
                color: isFinalized ? "var(--success)" : "var(--blue-500)",
                margin: "0 0 12px 0",
              }}
            >
              {isFinalized ? "Evaluación Finalizada" : "Avance Guardado"}
            </h2>
            <p style={{ fontSize: 16, color: "var(--muted)", margin: "0 0 32px 0" }}>
              {isFinalized
                ? isStaff
                  ? "La evaluación ha quedado finalizada al 100% y lista para análisis de resultados."
                  : "Tu cuestionario se ha completado al 100% y fue enviado de forma confidencial al evaluador asignado."
                : pendingCount > 0
                  ? `Tus respuestas se han guardado correctamente. Te faltan ${pendingCount} pregunta(s) por responder${!isStaff && missingJustificationCount > 0 ? ` y ${missingJustificationCount} justificación(es) obligatoria(s)` : ""} para finalizar.`
                  : `Tu borrador se ha guardado correctamente. Aún te faltan ${missingJustificationCount} justificación(es) obligatoria(s) en respuestas menores a 5 para poder finalizar.`}
            </p>

            {evaluation && (
              <div
                className="card"
                style={{
                  border: `1px solid ${isFinalized ? "var(--success)" : "var(--blue-400)"}`,
                  borderRadius: 12,
                  padding: 24,
                  marginBottom: 32,
                  textAlign: "left",
                }}
              >
                <h3 style={{ marginTop: 0, marginBottom: 16, color: "var(--blue-400, #3b82f6)" }}>
                  Estado de tu Cuestionario
                </h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>Evaluación</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>#{evaluation.id_evaluacion}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>Estado</div>
                    <div
                      style={{
                        fontSize: 16,
                        fontWeight: 700,
                        color: isFinalized ? "var(--success)" : "var(--warning)",
                      }}
                    >
                      {isFinalized ? "Finalizada" : "En progreso"}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>Preguntas Respondidas</div>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>
                      {answeredCount} de {totalQuestions} ({pendingCount} pendientes)
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>Progreso</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "var(--blue-500)" }}>{progressPercent}%</div>
                  </div>
                </div>

                {lastSavedAt && (
                  <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
                    <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 4 }}>Último guardado</div>
                    <div style={{ fontSize: 14 }}>{lastSavedAt}</div>
                  </div>
                )}
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {/* Solo Evaluador y Admin pueden ver los reportes y el Power BI */}
              {isStaff && (
                <>
                  <Link
                    to={`/results-dashboard/${idNum}`}
                    className="btn btn-primary"
                    style={{ textDecoration: "none", display: "block", padding: 12, fontSize: 16, fontWeight: 600 }}
                  >
                    Analizar Resultados en Power BI
                  </Link>
                  <Link
                    to={`/reports/${idNum}`}
                    className="btn"
                    style={{ textDecoration: "none", display: "block", padding: 12, fontSize: 16, fontWeight: 600 }}
                  >
                    {isFinalized ? "Ver Reporte Ejecutivo Completo" : "Ver Reporte Parcial"}
                  </Link>
                </>
              )}

              {!isFinalized && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setSuccessMessage(null)}
                  style={{ padding: 12, fontSize: 16, fontWeight: 600 }}
                >
                  {pendingCount > 0
                    ? `Continuar Respondiendo (${pendingCount} pendientes)`
                    : `Completar Justificaciones Obligatorias (${missingJustificationCount})`}
                </button>
              )}

              <Link
                to={isStaff ? "/asignaciones" : "/evaluations"}
                className={isFinalized && !isStaff ? "btn btn-primary" : "btn"}
                style={{ textDecoration: "none", display: "block", padding: 12, fontSize: 16, fontWeight: 600 }}
              >
                {isStaff ? "Volver a Asignaciones" : "Volver a Mis Evaluaciones"}
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div style={{ padding: 24 }}>
        {totalQuestions > 0 && (
          <div
            className="card"
            style={{
              position: "sticky",
              top: 8,
              zIndex: 40,
              padding: "12px 20px",
              marginBottom: 18,
              borderTop: "4px solid var(--blue-500)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                  <span>Progreso del Cuestionario</span>
                  <span>
                    {answeredCount} respondidas ·{" "}
                    <strong style={{ color: pendingCount > 0 ? "#d97706" : "#16a34a" }}>
                      {pendingCount} pendientes por responder
                    </strong>
                    {!isStaff && missingJustificationCount > 0 && (
                      <>
                        {" · "}
                        <button
                          type="button"
                          onClick={() => scrollToQuestion(missingJustificationQuestions[0].question.id)}
                          style={{
                            background: "none",
                            border: "none",
                            padding: 0,
                            color: submitAttempted ? "var(--danger)" : "#d97706",
                            fontWeight: 800,
                            fontSize: 12,
                            textDecoration: "underline",
                            cursor: "pointer",
                          }}
                        >
                          {missingJustificationCount} justificación{missingJustificationCount !== 1 ? "es" : ""} obligatoria{missingJustificationCount !== 1 ? "s" : ""} pendiente{missingJustificationCount !== 1 ? "s" : ""} (ver)
                        </button>
                      </>
                    )}
                  </span>
                </div>
                <div
                  style={{
                    background: "color-mix(in srgb, var(--text-primary) 14%, transparent)",
                    height: 12,
                    borderRadius: 999,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${progressPercent}%`,
                      height: "100%",
                      background: progressPercent === 100 ? "var(--success)" : "var(--blue-500)",
                      transition: "width 400ms ease",
                      borderRadius: 999,
                    }}
                  />
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 13, fontWeight: 700 }}>{progressPercent}% completado</div>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>
                    {autoSaving ? "Autoguardando…" : lastSavedAt ? `Guardado: ${lastSavedAt}` : "Autoguardado activo"}
                  </div>
                </div>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 999,
                    display: "grid",
                    placeItems: "center",
                    background: "var(--bg-page)",
                    border: "1px solid var(--border)",
                    fontWeight: 800,
                    color: progressPercent === 100 ? "var(--success)" : "var(--blue-500)",
                  }}
                >
                  {progressPercent}%
                </div>
              </div>
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <BackButton fallback={isStaff ? "/asignaciones" : "/evaluations"} />
            <h2 style={{ margin: 0 }}>
              {isStaff ? `Auditoría y Respuesta de Evaluación #${idNum}` : `Cuestionario de Evaluación #${idNum}`}
            </h2>
          </div>
          <Link to={isStaff ? "/asignaciones" : "/evaluations"} className="btn" style={{ textDecoration: "none" }}>
            {isStaff ? "Volver a Asignaciones" : "Mis Evaluaciones"}
          </Link>
        </div>

        {evaluation && (
          <p style={{ color: "var(--muted)", fontSize: 14 }}>
            Estado actual:{" "}
            <strong style={{ color: isResolved ? "var(--success)" : "var(--warning)" }}>
              {evaluation.estado || "Pendiente"}
            </strong>
            {pendingCount > 0
              ? ` · Faltan ${pendingCount} de ${totalQuestions} preguntas por responder`
              : " · Todas las preguntas han sido respondidas"}
          </p>
        )}

        {evaluation && !isStaff && !isAssignee && (
          <div
            role="alert"
            style={{
              marginTop: 12,
              padding: "12px 14px",
              borderRadius: 8,
              border: "1px solid color-mix(in srgb, var(--warning) 35%, var(--border))",
              background: "color-mix(in srgb, var(--warning) 14%, var(--surface))",
              fontSize: 14,
            }}
          >
            Esta evaluación tiene otro usuario como titular. Solo el usuario asignado o el evaluador supervisor pueden responder este cuestionario.
          </div>
        )}

        {loading && <p style={{ marginTop: 16 }}>Cargando preguntas…</p>}
        {error && (
          <p style={{ marginTop: 16, color: "var(--danger)" }} role="alert">
            {error}
          </p>
        )}

        {!loading && evaluation && canRespondToQuestionnaire && (
          <div className="card" style={{ marginTop: 20 }}>
            <h3 style={{ marginTop: 0 }}>Preguntas del Cuestionario</h3>
            <p style={{ fontSize: 14, color: "var(--muted)" }}>
              {isStaff
                ? "Selecciona una calificación del 1 al 5 para cada control. Cuando el valor sea inferior a 5, el campo de comentario se resaltará para facilitar el registro de hallazgos (opcional para el evaluador)."
                : "Selecciona una calificación del 1 al 5 para cada pregunta. Siempre que elijas un valor diferente a 5, deberás explicar brevemente el motivo en el campo resaltado."}
            </p>

            {questionsFlat.length === 0 ? (
              <p style={{ color: "var(--muted)" }}>
                No hay preguntas vinculadas a este formulario.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 16 }}>
                {questionsFlat.map(({ controlName, question: q }, index) => {
                  const currentVal = getQuestionValor(q.id);
                  const currentComment = getQuestionComment(q.id);
                  const hasComment = currentComment.trim().length > 0;
                  const isAnswered = currentVal >= 1 && currentVal <= 5;
                  const needsComment = isAnswered && currentVal !== 5;
                  const isMissingMandatory = !isStaff && needsComment && !hasComment;
                  const showHighlight = needsComment && !hasComment;
                  const showErrorState = isMissingMandatory && submitAttempted;

                  const cardBorderColor = showErrorState
                    ? "var(--danger)"
                    : showHighlight
                      ? "#d97706"
                      : isAnswered
                        ? "var(--border)"
                        : "rgba(217,119,6,0.45)";

                  const commentLabel = isStaff
                    ? needsComment
                      ? `Observación / evidencia sobre la calificación (${currentVal}/5)`
                      : "Comentario / Evidencia de auditoría (opcional)"
                    : needsComment
                      ? `Explique brevemente por qué eligió ${currentVal}/5 en esta pregunta`
                      : currentVal === 5
                        ? "Observación adicional (opcional)"
                        : "Justificación de su respuesta";

                  const commentPlaceholder = isStaff
                    ? needsComment
                      ? "Opcional: registre brevemente la brecha detectada o evidencia de auditoría..."
                      : "Opcional: agregue evidencia o nota técnica del evaluador..."
                    : needsComment
                      ? "Describa brevemente por qué eligió esta respuesta y qué impide actualmente cumplir el nivel máximo (5)..."
                      : currentVal === 5
                        ? "Si lo desea, puede agregar un comentario adicional (opcional)..."
                        : "Seleccione un valor del 1 al 5 (si es diferente a 5, deberá explicar brevemente el motivo)...";

                  return (
                    <div
                      key={q.id}
                      ref={(el) => {
                        questionCardRefs.current[q.id] = el;
                      }}
                      style={{
                        padding: 16,
                        borderRadius: 10,
                        border: `1.5px solid ${cardBorderColor}`,
                        background: showErrorState
                          ? "color-mix(in srgb, var(--danger) 5%, var(--bg-page))"
                          : "var(--bg-page)",
                        transition: "border-color 0.18s ease, background 0.18s ease",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--muted)" }}>
                          Pregunta #{index + 1} · {controlName}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: showErrorState
                              ? "var(--danger)"
                              : isMissingMandatory
                                ? "#d97706"
                                : isAnswered
                                  ? "var(--success)"
                                  : "#d97706",
                          }}
                        >
                          {isMissingMandatory
                            ? `Calificada (${currentVal}/5) · Falta explicar el motivo`
                            : isAnswered
                              ? `Respondida (${currentVal}/5)`
                              : "Pendiente por responder"}
                        </span>
                      </div>
                      <div style={{ fontWeight: 600, marginBottom: 12, lineHeight: 1.45 }}>{q.text}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-start" }}>
                        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13 }}>
                          Valor (1–5)
                          <div style={{ display: "flex", gap: 6 }}>
                            {[1, 2, 3, 4, 5].map((v) => {
                              const selected = currentVal === v;
                              return (
                                <button
                                  key={v}
                                  type="button"
                                  disabled={saving || isLockedForCurrentUser}
                                  onClick={() => {
                                    setHasSessionEdits(true);
                                    setAnswersForm((prev) => ({
                                      ...prev,
                                      [q.id]: { valor: String(v), comentario: prev[q.id]?.comentario ?? currentComment },
                                    }));
                                    if (v !== 5 && !hasComment) {
                                      setTimeout(() => {
                                        commentInputRefs.current[q.id]?.focus();
                                      }, 30);
                                    }
                                  }}
                                  style={{
                                    width: 36,
                                    height: 36,
                                    borderRadius: 8,
                                    border: selected ? "2px solid var(--blue-500)" : "1px solid var(--border)",
                                    background: selected ? "var(--blue-500)" : "var(--surface)",
                                    color: selected ? "#fff" : "var(--text-primary)",
                                    fontWeight: selected ? 700 : 600,
                                    fontSize: 14,
                                    cursor: saving || isLockedForCurrentUser ? "not-allowed" : "pointer",
                                    transition: "all 0.15s",
                                    outline: "none",
                                    flexShrink: 0,
                                  }}
                                  onMouseDown={(e) => e.preventDefault()}
                                >
                                  {v}
                                </button>
                              );
                            })}
                          </div>
                        </label>
                        <label style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1, minWidth: 260, fontSize: 13 }}>
                          <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 6 }}>
                            <span
                              style={{
                                fontWeight: showHighlight ? 700 : 500,
                                color: showErrorState
                                  ? "var(--danger)"
                                  : showHighlight
                                    ? "#d97706"
                                    : "var(--text-primary)",
                              }}
                            >
                              {commentLabel}
                            </span>
                            {needsComment && !isStaff && (
                              <span
                                style={{
                                  fontSize: 10.5,
                                  fontWeight: 800,
                                  padding: "2px 8px",
                                  borderRadius: 999,
                                  background: hasComment
                                    ? "rgba(22, 163, 74, 0.14)"
                                    : showErrorState
                                      ? "rgba(220, 38, 38, 0.14)"
                                      : "rgba(217, 119, 6, 0.16)",
                                  color: hasComment
                                    ? "var(--success)"
                                    : showErrorState
                                      ? "var(--danger)"
                                      : "#d97706",
                                  textTransform: "uppercase",
                                  letterSpacing: 0.4,
                                }}
                              >
                                {hasComment ? "Justificado" : "Obligatorio"}
                              </span>
                            )}
                            {needsComment && isStaff && (
                              <span
                                style={{
                                  fontSize: 10.5,
                                  fontWeight: 700,
                                  padding: "2px 8px",
                                  borderRadius: 999,
                                  background: hasComment
                                    ? "rgba(22, 163, 74, 0.14)"
                                    : "rgba(217, 119, 6, 0.15)",
                                  color: hasComment ? "var(--success)" : "#d97706",
                                }}
                              >
                                {hasComment ? "Observación registrada" : "Recomendado (Opcional)"}
                              </span>
                            )}
                          </span>
                          <input
                            ref={(el) => {
                              commentInputRefs.current[q.id] = el;
                            }}
                            type="text"
                            value={currentComment}
                            placeholder={commentPlaceholder}
                            disabled={saving || isLockedForCurrentUser}
                            required={!isStaff && needsComment}
                            onChange={(e) => {
                              setHasSessionEdits(true);
                              setAnswersForm((prev) => ({
                                ...prev,
                                [q.id]: { valor: prev[q.id]?.valor ?? (currentVal ? String(currentVal) : ""), comentario: e.target.value },
                              }));
                            }}
                            style={{
                              padding: "9px 12px",
                              borderRadius: 8,
                              border: showErrorState
                                ? "2px solid var(--danger)"
                                : showHighlight
                                  ? "2px solid #d97706"
                                  : needsComment && hasComment
                                    ? "1.5px solid var(--success)"
                                    : "1px solid var(--border)",
                              background: showErrorState
                                ? "color-mix(in srgb, var(--danger) 8%, var(--surface))"
                                : showHighlight
                                  ? "color-mix(in srgb, #f59e0b 10%, var(--surface))"
                                  : "var(--surface)",
                              boxShadow: showErrorState
                                ? "0 0 0 3px rgba(220, 38, 38, 0.18)"
                                : showHighlight
                                  ? "0 0 0 3px rgba(245, 158, 11, 0.18)"
                                  : "none",
                              color: "var(--text-primary)",
                              transition: "border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease",
                            }}
                          />
                          {showErrorState && (
                            <span style={{ fontSize: 11.5, fontWeight: 600, color: "var(--danger)" }}>
                              Este campo es obligatorio cuando la respuesta es diferente a 5. Explique brevemente el motivo.
                            </span>
                          )}
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ marginTop: 20, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
              {pendingCount === 0 ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={saving || questionsFlat.length === 0 || isLockedForCurrentUser || !canFinalizeEvaluation}
                    onClick={() => void handleSaveAnswers("auto")}
                    title={
                      !canFinalizeEvaluation && !isStaff
                        ? `Debes explicar el motivo en las ${missingJustificationCount} pregunta(s) con valor diferente a 5 antes de finalizar.`
                        : undefined
                    }
                    style={{
                      opacity: !canFinalizeEvaluation && !isLockedForCurrentUser ? 0.55 : 1,
                      cursor: !canFinalizeEvaluation && !isLockedForCurrentUser ? "not-allowed" : "pointer",
                    }}
                  >
                    {isLockedForCurrentUser
                      ? "Evaluación finalizada"
                      : saving
                        ? "Guardando…"
                        : "Finalizar y Enviar Evaluación"}
                  </button>

                  {!isStaff && missingJustificationCount > 0 && !isLockedForCurrentUser && (
                    <>
                      <button
                        type="button"
                        className="btn"
                        disabled={saving}
                        onClick={() => void handleSaveAnswers("draft")}
                      >
                        Guardar Borrador (Sin finalizar)
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => {
                          setSubmitAttempted(true);
                          scrollToQuestion(missingJustificationQuestions[0].question.id);
                        }}
                      >
                        Ir a justificación obligatoria pendiente ({missingJustificationCount})
                      </button>
                    </>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={saving || questionsFlat.length === 0 || isLockedForCurrentUser}
                  onClick={() => void handleSaveAnswers("draft")}
                >
                  {isLockedForCurrentUser
                    ? "Evaluación finalizada"
                    : saving
                      ? "Guardando…"
                      : `Guardar Avance (${pendingCount} pendientes)`}
                </button>
              )}

              {isStaff && (
                <Link to={`/reports/${idNum}`} className="btn btn-icon" style={{ textDecoration: "none" }} title="Ver informe confidencial">
                  <img src={viewIcon} alt="Ver informe" width={18} height={18} />
                </Link>
              )}
            </div>

            {!isStaff && pendingCount === 0 && missingJustificationCount > 0 && !isLockedForCurrentUser && (
              <div
                role="alert"
                style={{
                  marginTop: 12,
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: "1px solid color-mix(in srgb, #d97706 45%, var(--border))",
                  background: "color-mix(in srgb, #f59e0b 10%, var(--surface))",
                  fontSize: 13,
                  color: "var(--text-primary)",
                }}
              >
                <strong>No es posible finalizar todavía:</strong> faltan{" "}
                <strong>{missingJustificationCount}</strong> justificación{missingJustificationCount !== 1 ? "es" : ""} obligatoria{missingJustificationCount !== 1 ? "s" : ""} en preguntas calificadas con valor diferente a 5. Puedes guardar tu borrador o completar los campos resaltados para habilitar el envío final.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal de confirmación al intentar salir mientras se responde el cuestionario */}
      <Modal
        open={leaveModalOpen}
        onClose={cancelLeavePrompt}
        title="¿Seguro que deseas salir del cuestionario?"
        width="min(560px, 94vw)"
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: 8 }}>
            <button
              type="button"
              className="btn"
              disabled={savingBeforeExit}
              onClick={confirmLeaveWithoutSaving}
              style={{
                borderColor: "var(--danger)",
                color: "var(--danger)",
              }}
            >
              Salir sin guardar
            </button>
            <button
              type="button"
              className="btn"
              disabled={savingBeforeExit}
              onClick={() => void confirmSaveDraftAndLeave()}
            >
              {savingBeforeExit ? "Guardando borrador..." : "Guardar borrador y salir"}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={savingBeforeExit}
              onClick={cancelLeavePrompt}
            >
              Quedarme en el cuestionario
            </button>
          </div>
        }
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 14, lineHeight: 1.55, color: "var(--text-primary)" }}>
          <p style={{ margin: 0 }}>
            {hasUnsavedChanges
              ? "Tienes respuestas o comentarios recientes que aún no se han guardado manualmente. Si sales ahora podrías perder esa información."
              : "Estás en medio de la respuesta de esta evaluación. Si sales ahora sin guardar tu avance podrías perder información ingresada recientemente."}
          </p>
          <div
            style={{
              padding: "10px 14px",
              borderRadius: 8,
              background: "var(--bg-page)",
              border: "1px solid var(--border)",
              fontSize: 13,
              color: "var(--muted)",
            }}
          >
            Avance actual: <strong style={{ color: "var(--text-primary)" }}>{completedCount} de {totalQuestions}</strong> preguntas completas
            {pendingCount > 0 ? ` · ${pendingCount} sin responder` : ""}
            {!isStaff && missingJustificationCount > 0 ? ` · ${missingJustificationCount} sin justificación obligatoria` : ""}.
          </div>
        </div>
      </Modal>
    </Layout>
  );
};

export default EvaluationWorkflowPage;
