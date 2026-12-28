import React from "react";

export default function ValidationPanel({ issues, onFocusElement, onRevalidate }) {
  return (
    <section className="bpm-validation">
      <div className="bpm-validation-head">
        <strong>Diagnóstico del modelo ({issues.length})</strong>
        <button type="button" className="bpm-btn" onClick={onRevalidate}>
          Revalidar
        </button>
      </div>
      {issues.length === 0 ? (
        <div className="bpm-valid-ok">
          ✓ Modelo válido: sin errores ni advertencias detectadas.
        </div>
      ) : (
        <ul className="bpm-issue-list">
          {issues.map((issue) => (
            <li
              key={issue.id}
              className={`bpm-issue ${issue.severity}`}
              onClick={() => issue.elementId && onFocusElement(issue.elementId)}
            >
              <span className="bpm-issue-badge">
                {issue.severity === "error" ? "ERROR" : "AVISO"}
              </span>
              <span>{issue.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}