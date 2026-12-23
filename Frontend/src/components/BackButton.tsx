import React from "react";
import { useNavigate } from "react-router-dom";
import { requestNavigationLeave } from "../utils/navigationGuard";

type Props = {
  fallback?: string;
  className?: string;
};

export default function BackButton({ fallback = "/asignaciones", className }: Props) {
  const navigate = useNavigate();
  const handle = () => {
    requestNavigationLeave(() => {
      try {
        if (window.history.state?.rayEvalGuard && window.history.length > 2) {
          navigate(-2);
        } else if (window.history.length > 1) {
          navigate(-1);
        } else {
          navigate(fallback);
        }
      } catch (_e) {
        navigate(fallback);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handle}
      className={className ? className : "btn btn-secondary"}
      aria-label="Volver"
      style={{ marginRight: 12 }}
    >
      ← Volver
    </button>
  );
}
