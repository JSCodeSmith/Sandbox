import React from "react";

export default function ParticipantsPanel({
  participants,
  activeLane,
  delays,
  errors,
  onChangeDelay,
  onToggleError,
}) {
  return (
    <aside className="swim-panel">
      <div className="swim-panel-title">Participantes y Experimentos</div>
      <p className="swim-hint-text">
        Simula retrasos (minutos extra) o fallos excepcionales en cada departamento.
      </p>
      <div className="swim-lane-list">
        {participants.map((lane) => {
          const isCurrent = activeLane === lane;
          const delay = delays[lane] || 0;
          const hasError = Boolean(errors[lane]);
          return (
            <div
              key={lane}
              className={`swim-lane-card ${isCurrent ? "current" : ""} ${
                hasError ? "has-error" : ""
              }`}
            >
              <div className="swim-lane-head">
                <strong>{lane}</strong>
                {isCurrent && <span className="swim-badge-live">ACTIVO</span>}
              </div>
              <div className="swim-lane-controls">
                <label className="swim-mini-field">
                  <span>Retraso (+min): {delay}</span>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    step={5}
                    value={delay}
                    onChange={(e) => onChangeDelay(lane, Number(e.target.value))}
                  />
                </label>
                <button
                  type="button"
                  className={`swim-btn tiny ${hasError ? "danger" : ""}`}
                  onClick={() => onToggleError(lane)}
                >
                  {hasError ? "⚠ Excepción activa" : "Simular excepción"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}