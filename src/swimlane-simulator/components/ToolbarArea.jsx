import React from "react";

export default function ToolbarArea({
  scenarios,
  scenarioId,
  onSelectScenario,
  status,
  onStart,
  onPause,
  onStepNext,
  onReset,
  speedMs,
  onChangeSpeed,
  orientation,
  onToggleOrientation,
  mode,
  onChangeMode,
  onZoom,
}) {
  return (
    <header className="swim-toolbar">
      <div className="swim-toolbar-row">
        <select
          className="swim-select"
          value={scenarioId}
          onChange={(e) => onSelectScenario(e.target.value)}
        >
          {scenarios.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="swim-btn primary"
          onClick={status === "running" ? onPause : onStart}
        >
          {status === "running" ? "⏸ Pausar" : status === "paused" ? "▶ Reanudar" : "▶ Iniciar"}
        </button>

        <button type="button" className="swim-btn" onClick={onStepNext}>
          ⏭ Paso a paso
        </button>

        <button type="button" className="swim-btn" onClick={onReset}>
          ↺ Reiniciar
        </button>
      </div>

      <div className="swim-toolbar-row">
        <label className="swim-inline">
          <span>Velocidad:</span>
          <select
            className="swim-select small"
            value={speedMs}
            onChange={(e) => onChangeSpeed(Number(e.target.value))}
          >
            <option value={1800}>0.5× (Lenta)</option>
            <option value={1000}>1× (Normal)</option>
            <option value={450}>2× (Rápida)</option>
          </select>
        </label>

        <button type="button" className="swim-btn" onClick={onToggleOrientation}>
          Carriles: {orientation === "horizontal" ? "Horizontales" : "Verticales"}
        </button>

        <div className="swim-mode-switch">
          <button
            type="button"
            className={`swim-btn ${mode === "didactic" ? "active" : ""}`}
            onClick={() => onChangeMode("didactic")}
          >
            📘 Didáctico
          </button>
          <button
            type="button"
            className={`swim-btn ${mode === "analytical" ? "active" : ""}`}
            onClick={() => onChangeMode("analytical")}
          >
            📊 Analítico
          </button>
        </div>

        <button type="button" className="swim-btn" onClick={() => onZoom(-0.15)}>
          －
        </button>
        <button type="button" className="swim-btn" onClick={() => onZoom("fit")}>
          Ajustar
        </button>
        <button type="button" className="swim-btn" onClick={() => onZoom(0.15)}>
          ＋
        </button>
      </div>
    </header>
  );
}