import { apiFetch } from "./apiClient";

export type AnswerValue = { valor?: number; comentario?: string };

export type EvaluationApiRow = {
  id_evaluacion: number;
  id_empresa: number;
  id_formulario: number;
  id_usuario: number;
  fecha: string;
  estado: string;
  /** Alias útil para vistas que lean la API en inglés */
  organization_id?: number;
  user_id?: number;
  evaluator_id?: number;
  id_evaluador?: number;
  id?: number;
  created_at?: string | null;
  formulario_nombre?: string | null;
};

export type EvaluationDetail = EvaluationApiRow & {
  answers: Record<string, AnswerValue>;
};

async function readErrorMessage(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const body = JSON.parse(text) as { detail?: unknown };
    const { detail } = body;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const msgs = detail
        .map((item) =>
          item && typeof item === "object" && "msg" in item ? String((item as { msg: string }).msg) : "",
        )
        .filter(Boolean);
      if (msgs.length) return msgs.join(" ");
    }
  } catch {
    // ignore
  }
  return text || res.statusText || `HTTP ${res.status}`;
}

function normalizeEvaluation(raw: Record<string, unknown>): EvaluationApiRow {
  const id_evaluacion = Number(raw.id_evaluacion ?? raw.id ?? 0);
  const id_empresa = Number(raw.id_empresa ?? raw.organization_id ?? 0);
  const id_formulario = Number(raw.id_formulario ?? 0);
  const id_usuario = Number(raw.id_usuario ?? raw.user_id ?? 0);
  let fecha = "";
  if (raw.fecha != null && raw.fecha !== "") {
    fecha = String(raw.fecha).slice(0, 10);
  }
  const estado = String(raw.estado ?? "");
  const id_evaluador = raw.id_evaluador != null ? Number(raw.id_evaluador) : (raw.evaluator_id != null ? Number(raw.evaluator_id) : undefined);
  const created_at =
    raw.created_at != null
      ? String(raw.created_at)
      : raw.creado_en != null
        ? String(raw.creado_en)
        : null;
  const formulario_nombre =
    raw.formulario_nombre != null && String(raw.formulario_nombre).trim() !== ""
      ? String(raw.formulario_nombre)
      : null;
  return {
    id_evaluacion,
    id_empresa,
    id_formulario,
    id_usuario,
    fecha,
    estado,
    organization_id: id_empresa,
    user_id: id_usuario,
    evaluator_id: id_evaluador,
    id_evaluador,
    id: id_evaluacion,
    created_at,
    formulario_nombre,
  };
}

function parseAnswers(raw: Record<string, unknown>): Record<string, AnswerValue> {
  const a = raw.answers;
  if (!a || typeof a !== "object" || Array.isArray(a)) return {};
  const out: Record<string, AnswerValue> = {};
  for (const [k, v] of Object.entries(a as Record<string, unknown>)) {
    if (v != null && typeof v === "object" && !Array.isArray(v)) {
      const obj = v as Record<string, unknown>;
      const valorRaw = obj.valor;
      const valor =
        typeof valorRaw === "number"
          ? valorRaw
          : typeof valorRaw === "string" && valorRaw.trim() !== ""
            ? Number(valorRaw)
            : undefined;
      const comentario = obj.comentario != null ? String(obj.comentario) : undefined;
      out[k] = {
        valor: valor !== undefined && !Number.isNaN(valor) ? valor : undefined,
        comentario,
      };
    }
  }
  return out;
}

export function normalizeEvaluationDetail(raw: Record<string, unknown>): EvaluationDetail {
  return {
    ...normalizeEvaluation(raw),
    answers: parseAnswers(raw),
  };
}

export async function listEvaluations(params?: { id_empresa?: number }): Promise<EvaluationApiRow[]> {
  const q =
    params?.id_empresa != null ? `?id_empresa=${encodeURIComponent(String(params.id_empresa))}` : "";
  const response = await apiFetch(`/evaluations${q}`, { method: "GET" });
  if (!response.ok) {
    throw new Error("No se pudo cargar evaluaciones");
  }
  const data = (await response.json()) as unknown;
  if (!Array.isArray(data)) return [];
  return data.map((item) => normalizeEvaluation(item as Record<string, unknown>));
}

export async function getEvaluationById(id: string | number): Promise<EvaluationDetail> {
  const response = await apiFetch(`/evaluations/${id}`, { method: "GET" });
  if (!response.ok) {
    throw new Error("No se pudo cargar la evaluación");
  }
  const raw = (await response.json()) as Record<string, unknown>;
  return normalizeEvaluationDetail(raw);
}

export async function createEvaluation(payload: {
  id_empresa: number;
  id_formulario: number;
  id_usuario?: number;
  id_evaluador?: number;
  fecha?: string;
  estado?: string;
}): Promise<EvaluationDetail> {
  const response = await apiFetch("/evaluations", {
    method: "POST",
    body: JSON.stringify({
      id_empresa: payload.id_empresa,
      id_formulario: payload.id_formulario,
      id_usuario: payload.id_usuario,
      evaluator_id: payload.id_evaluador,
      fecha: payload.fecha,
      estado: payload.estado,
    }),
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
  const raw = (await response.json()) as Record<string, unknown>;
  return normalizeEvaluationDetail(raw);
}

export async function patchEvaluation(
  id: string | number,
  patch: { id_empresa?: number; id_formulario?: number; id_usuario?: number; id_evaluador?: number; estado?: string; fecha?: string; answers?: Record<string, AnswerValue> },
): Promise<EvaluationDetail> {
  const body: Record<string, unknown> = {};
  if (patch.id_empresa != null) body.id_empresa = patch.id_empresa;
  if (patch.id_formulario != null) body.id_formulario = patch.id_formulario;
  if (patch.id_usuario != null) body.id_usuario = patch.id_usuario;
  if (patch.id_evaluador !== undefined) body.evaluator_id = patch.id_evaluador;
  if (patch.estado != null) body.estado = patch.estado;
  if (patch.fecha != null) body.fecha = patch.fecha;
  if (patch.answers != null) body.answers = patch.answers;
  const response = await apiFetch(`/evaluations/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
  const raw = (await response.json()) as Record<string, unknown>;
  return normalizeEvaluationDetail(raw);
}

export async function deleteEvaluation(id: string | number): Promise<void> {
  const response = await apiFetch(`/evaluations/${id}`, { method: "DELETE" });
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }
}
