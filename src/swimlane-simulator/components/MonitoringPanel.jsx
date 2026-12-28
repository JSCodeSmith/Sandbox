import React from "react";

export default function MonitoringPanel({
  status,
  activeStep,
  completedIds,
  totalSteps,
  totalMinutes,
  bottleneckLane,
  decisionsLog,
  history,
  mode,
}) {
  const progress =
    totalSteps > 0 ? Math.min(100, Math.round((completedIds.length / totalSteps) * 100)) : 0;

  return (
    <section className="swim-monitor">
      <div className="swim-kpis">
        <div className="swim-kpi">
          <span>Estado</span>
          <strong>{status.toUpperCase()}</strong>
        </div>
        <div className="swim-kpi">
          <span>Responsable actual</span>
          <strong>{activeStep?.lane || "—"}</strong>
        </div>
        <div className="swim-kpi">
          <span>Progreso</span>
          <strong>
            {progress}% ({completedIds.length}/{totalSteps})
          </strong>
        </div>
        <div className="swim-kpi">
          <span>Tiempo acumulado</span>
          <strong>{totalMinutes} min</strong>
        </div>
        {mode === "analytical" && (
          <div className="swim-kpi highlight">
            <span>Cuello de botella</span>
            <strong>{bottleneckLane || "Ninguno"}</strong>
          </div>
        )}
      </div>

      <div className="swim-monitor-cols">
        <div className="swim-subbox">
          <h4>Decisiones y Rutas ({decisionsLog.length})</h4>
          {decisionsLog.length === 0 ? (
            <p className="swim-muted">Sin decisiones registradas aún.</p>
          ) : (
            <ul className="swim-log-list">
              {decisionsLog.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          )}
        </div>

        <div className="swim-subbox">
          <h4>Historial de Ejecución ({history.length})</h4>
          {history.length === 0 ? (
            <p className="swim-muted">Aún no se han ejecutado pasos.</p>
          ) : (
            <ul className="swim-log-list">
              {history.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}